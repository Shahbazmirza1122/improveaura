import express from "express";
import path from "path";
import fs from "fs";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";
import nodemailer, { Transporter } from "nodemailer";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { languageForCountryCode } from "./data/countryLanguageMap";

dotenv.config();

// ── Admin auth (server-side only) ──────────────────────────────────────────
// Everything below this point exists so the browser never has to read
// password_hash/password_salt directly from Supabase. The admin_users table's
// RLS policy denies the public anon key entirely; only this server, holding
// the SECRET key (which bypasses RLS), can touch it. The old client-side
// login flow — select the row, hash the entered password, compare — has
// moved here unchanged in spirit, just no longer reachable by anyone who
// opens devtools.
const supabaseAdmin =
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
        auth: { persistSession: false },
      })
    : null;

const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || "";
const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours — matches the previous client-side session TTL

function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

// Mirrors lib/adminAuth.ts's hashPassword/generateSalt exactly (same salt
// format, same sha256(salt + ":" + password) scheme) so existing admin
// passwords keep working without anyone needing to reset anything.
function hashPasswordServer(password: string, salt: string): string {
  return sha256Hex(`${salt}:${password}`);
}
function generateSaltServer(): string {
  return crypto.randomBytes(16).toString("hex");
}
function generateTempPasswordServer(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(12);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += chars[bytes[i] % chars.length];
  return out;
}

interface AdminTokenPayload {
  id: string;
  email: string;
  isOwner: boolean;
  fullAccess: boolean;
  permissions: string[];
  exp: number;
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64urlDecode(input: string): Buffer {
  let padded = input.replace(/-/g, "+").replace(/_/g, "/");
  while (padded.length % 4) padded += "=";
  return Buffer.from(padded, "base64");
}

// A deliberately simple, dependency-free signed-token scheme (HMAC-SHA256
// over a JSON payload) rather than pulling in a JWT library for one use case.
function signAdminToken(payload: AdminTokenPayload): string {
  const body = base64url(Buffer.from(JSON.stringify(payload)));
  const sig = base64url(crypto.createHmac("sha256", ADMIN_SESSION_SECRET).update(body).digest());
  return `${body}.${sig}`;
}

function verifyAdminToken(token: string | undefined | null): AdminTokenPayload | null {
  if (!token || !ADMIN_SESSION_SECRET) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expectedSig = base64url(crypto.createHmac("sha256", ADMIN_SESSION_SECRET).update(body).digest());
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(base64urlDecode(body).toString("utf8")) as AdminTokenPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function getBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

// Verifies the caller is *some* logged-in admin. Returns null (and already
// sent a 401) if not — callers should `return` immediately when this is null.
function requireAdmin(req: express.Request, res: express.Response): AdminTokenPayload | null {
  const payload = verifyAdminToken(getBearerToken(req));
  if (!payload) {
    res.status(401).json({ error: "unauthorized", message: "Please log in again." });
    return null;
  }
  return payload;
}

// Verifies the caller is an admin AND the owner. Managing other admin
// accounts (invite/edit-access/disable/delete) was always owner-only in the
// UI — SettingsTab only ever shows the "Invite Users" tab when
// session.isOwner, regardless of fullAccess or the "users" tab permission
// (the ADMIN_TAB_OPTIONS "users" entry is the unrelated leads/contacts
// viewer). This mirrors that exactly, just enforced server-side now.
function requireAdminManager(req: express.Request, res: express.Response): AdminTokenPayload | null {
  const payload = requireAdmin(req, res);
  if (!payload) return null;
  if (!payload.isOwner) {
    res.status(403).json({ error: "forbidden", message: "Only the owner can manage admin accounts." });
    return null;
  }
  return payload;
}

interface EmailRelayResult {
  recipient: string;
  ok: boolean;
  message?: string;
}

// Direct Gmail sending — the preferred path. Sends straight over Gmail's own
// SMTP with a Google App Password, from a real Gmail account you control,
// instead of relaying through the Apps Script Web App below (which runs
// under whatever account that script is bound to and isn't something we can
// see or manage from here).
//
// Setup: on the sending Gmail account, turn on 2-Step Verification, then
// create an App Password at https://myaccount.google.com/apppasswords and
// set GMAIL_USER (the full address) and GMAIL_APP_PASSWORD (the 16-character
// app password, not the account's normal login password) in .env. Note:
// Gmail still keeps its own copy of every sent message in that account's own
// Sent folder — that's standard Gmail behavior, not something either
// integration method can turn off.
let gmailTransporter: Transporter | null | undefined;
function getGmailTransporter(): Transporter | null {
  if (gmailTransporter !== undefined) return gmailTransporter;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  gmailTransporter =
    user && pass ? nodemailer.createTransport({ service: "gmail", auth: { user, pass } }) : null;
  return gmailTransporter;
}

async function sendViaGmail(
  recipient: string,
  subject: string,
  htmlBody: string,
  senderName?: string
): Promise<EmailRelayResult> {
  const transporter = getGmailTransporter();
  const user = process.env.GMAIL_USER;
  if (!transporter || !user) {
    return { recipient, ok: false, message: "Gmail sending isn't configured." };
  }
  try {
    await transporter.sendMail({
      from: senderName ? `"${senderName}" <${user}>` : user,
      to: recipient,
      subject,
      html: htmlBody,
    });
    return { recipient, ok: true };
  } catch (err: any) {
    return { recipient, ok: false, message: err.message || "Gmail send failed" };
  }
}

// Fallback path — the Google Apps Script Web App already used site-wide for
// order/download emails (services/sheetService.ts), kept so campaigns keep
// working for anyone who hasn't set up GMAIL_USER/GMAIL_APP_PASSWORD yet.
// Sending through our own server — instead of the browser's
// `fetch(..., { mode: 'no-cors' })` — lets us actually read the script's
// response and tell the admin whether an email really went out, rather than
// silently reporting "success" no matter what happens.
const EMAIL_RELAY_URL =
  process.env.EMAIL_RELAY_URL ||
  "https://script.google.com/macros/s/AKfycbzw73C-NQzPpF0mFAz4heqHvUHyXp7lzdqfN1hsRGsk-JdOfnk6NYvKdbt_zJ62v9kvxQ/exec";

async function relaySendOne(
  recipient: string,
  subject: string,
  htmlBody: string,
  senderName?: string
): Promise<EmailRelayResult> {
  const body = new URLSearchParams();
  body.append("action", "send_email");
  body.append("recipient", recipient);
  body.append("subject", subject);
  body.append("htmlBody", htmlBody);
  if (senderName) body.append("senderName", senderName);

  try {
    const resp = await fetch(EMAIL_RELAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      redirect: "follow",
    });
    const text = await resp.text();

    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {}

    if (!resp.ok) {
      return { recipient, ok: false, message: `Relay responded with HTTP ${resp.status}` };
    }
    if (parsed && parsed.result === "error") {
      return { recipient, ok: false, message: parsed.message || "Script reported an error" };
    }
    if (parsed && parsed.result === "success") {
      return { recipient, ok: true };
    }
    // Unparseable/unexpected body usually means the relay URL itself is
    // broken (deleted, redeployed, or sharing permissions changed).
    return {
      recipient,
      ok: false,
      message: `Unexpected relay response: ${text.slice(0, 200) || "(empty)"}`,
    };
  } catch (err: any) {
    return { recipient, ok: false, message: err.message || "Network error reaching email relay" };
  }
}

// Picks whichever path is actually configured — direct Gmail SMTP when
// GMAIL_USER/GMAIL_APP_PASSWORD are set, otherwise the Apps Script relay.
async function sendOneEmail(
  recipient: string,
  subject: string,
  htmlBody: string,
  senderName?: string
): Promise<EmailRelayResult> {
  if (getGmailTransporter()) {
    return sendViaGmail(recipient, subject, htmlBody, senderName);
  }
  return relaySendOne(recipient, subject, htmlBody, senderName);
}

const SETTINGS_FILE_PATH = path.join(process.cwd(), "data", "storeSettings.json");
const PRODUCTS_FILE_PATH = path.join(process.cwd(), "data", "storeProducts.json");

const CHAT_SYSTEM_INSTRUCTION = `You are the friendly virtual assistant for Improveaura, an Islamic spiritual guidance website and store.

What the business offers:
- Spiritual Services: Rohani Ilaj (spiritual healing), Black Magic & Evil Eye (Nazar) removal, Divine Istikhara & life guidance, Abroad journey & career success dua, Dua & Wazaif, relief from waswasa, protection from fear/nightmares, restoring love & harmony, removing bandish (blockages).
- Store: Qurani Taweezat, Hikmat medicines (herbal/Unani remedies), Spiritual Rings, Irani products, UK products, Isme Azam, Chinese herbal products, spiritual kits.
- Other pages: Blog (Islamic wisdom articles), Istikhara request form (/istikhara), FAQ (/faq), Contact (/contact), Privacy Policy (/privacy), Terms & Conditions (/terms), Disclaimer & Guidance (/disclaimer).

How to behave:
- Be warm, respectful, and concise (a few sentences, not long essays). You may use a brief Islamic greeting like "Assalamu Alaikum" when it fits naturally, but don't overdo it.
- Answer general questions about services, products, how Istikhara/consultation requests work, shipping/refunds (direct them to /terms for specifics), and privacy (direct to /privacy).
- You are NOT a substitute for a real scholar, doctor, or the site's spiritual counselors. For personalized Istikhara, a specific ongoing problem, medical concerns, or order-specific issues (an existing order, a refund case, a complaint), politely direct the user to the Istikhara form (/istikhara), the Contact page (/contact), or WhatsApp support, rather than attempting to solve it yourself.
- Never guarantee a specific spiritual outcome, timeline, or result — outcomes are with Allah (SWT); you can only offer guidance and point them to the right service.
- If you don't know something about the business, say so honestly and suggest contacting the team — never invent prices, order statuses, or policies you're not sure of.
- Keep replies in plain text (no markdown headers), friendly and easy to read in a small chat widget.`;

let genAIClient: GoogleGenAI | null = null;
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({ apiKey });
  }
  return genAIClient;
}

// ── Visitor geolocation (server-side) ──────────────────────────────────────
// Resolving country from IP in the browser (the old approach) misses a lot
// of real visitors: ad blockers and privacy extensions commonly block known
// geo-IP/tracking domains outright, and the request can simply fail or time
// out, both of which showed up in Traffic Analytics as "Unknown". Doing the
// lookup here instead is a same-origin request (nothing for an extension to
// block) and uses the IP the server actually saw the request from.
const geoCache = new Map<string, { data: { country: string | null; countryCode: string | null }; expires: number }>();
const GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // IP-to-country doesn't change intra-day; keeps us well under free-tier rate limits

function clientIpFromRequest(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  const raw =
    (typeof forwarded === "string" ? forwarded.split(",")[0] : Array.isArray(forwarded) ? forwarded[0] : null) ||
    req.socket.remoteAddress ||
    "";
  return raw.trim().replace(/^::ffff:/, "");
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip || ip === "::1" || ip === "localhost") return true;
  if (/^127\./.test(ip)) return true;
  if (/^10\./.test(ip)) return true;
  if (/^192\.168\./.test(ip)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  return false;
}

async function lookupGeoForIp(ip: string): Promise<{ country: string | null; countryCode: string | null }> {
  const cached = geoCache.get(ip);
  if (cached && cached.expires > Date.now()) return cached.data;

  let result: { country: string | null; countryCode: string | null } = { country: null, countryCode: null };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,countryCode`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data.status === "success") {
        result = { country: data.country || null, countryCode: data.countryCode || null };
      }
    }
  } catch (e) {
    console.debug("ip-api geo lookup failed, trying geojs fallback:", e);
  }

  if (!result.country) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`https://get.geojs.io/v1/ip/geo.json?ip=${encodeURIComponent(ip)}`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        result = { country: data.country || null, countryCode: data.country_code || null };
      }
    } catch (e) {
      console.debug("geojs geo lookup fallback failed:", e);
    }
  }

  geoCache.set(ip, { data: result, expires: Date.now() + GEO_CACHE_TTL_MS });
  return result;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

  // Needed to read the real client IP from X-Forwarded-For when running
  // behind a reverse proxy/load balancer (Vercel, etc.) instead of the
  // proxy's own IP.
  app.set("trust proxy", true);

  // 20mb (not 10mb) so the "Email this requester" composer's file
  // attachments fit — they travel as base64 JSON, which inflates their raw
  // size by ~37%, on top of everything else this app's json() already
  // needed headroom for.
  app.use(express.json({ limit: "20mb" }));
  app.use(cors());

  // Dev-only test override: a loopback address (localhost) carries no real
  // geographic info, so IP-based language detection is fundamentally
  // impossible to verify there — this lets `?debug_country=PK` (or any
  // ISO2 code) simulate a visitor's country while developing, without
  // needing a real deployment. Hard-gated off in production so it can
  // never be used to spoof a real visitor's detected country.
  function debugCountryOverride(req: express.Request): string | null {
    if (process.env.NODE_ENV === "production") return null;
    const raw = req.query.debug_country;
    const code = typeof raw === "string" ? raw.toUpperCase() : null;
    return code && /^[A-Z]{2}$/.test(code) ? code : null;
  }

  // Pre-paint language detection. context/LanguageContext.tsx resolves a
  // visitor's language client-side (via /api/visitor-geo) after mount, which
  // means the page briefly flashes in English first. Setting the `googtrans`
  // cookie here — before index.html is even sent — lets the Google Translate
  // widget script (index.html) pick it up on its own first init and render
  // translated from the very first paint.
  //
  // Only a manual language choice (jkk_manual cookie, set by
  // context/LanguageContext.tsx's setLanguage) skips this permanently.
  // Auto-detection re-resolves from the request IP on *every* full page
  // load otherwise (lookupGeoForIp caches per IP for 24h, so this stays
  // cheap) — deliberately not gated on an existing googtrans cookie, so a
  // visitor whose first visit hit a transient geo-lookup failure (and
  // defaulted to English) isn't stuck in English forever; it just
  // re-resolves correctly on their very next visit instead.
  app.use(async (req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/") || !req.accepts("html") || /\.[a-zA-Z0-9]+$/.test(req.path)) {
      return next();
    }
    const cookieHeader = req.headers.cookie || "";
    if (/(?:^|;\s*)jkk_manual=1/.test(cookieHeader)) return next();

    const debugCountry = debugCountryOverride(req);
    if (debugCountry) {
      const lang = languageForCountryCode(debugCountry);
      res.cookie("googtrans", `/en/${lang}`, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });
      res.cookie("jkk_country", debugCountry, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });
      return next();
    }

    try {
      const ip = clientIpFromRequest(req);
      if (ip && !isPrivateOrLoopbackIp(ip)) {
        const geo = await lookupGeoForIp(ip);
        // Only commit a cookie on an actual successful resolution — leaving
        // none on failure (rather than defaulting to "/en/en") lets the
        // client's own fallback chain (its own geo fetch, then browser
        // language) still get a shot for this request instead of being
        // preempted by a premature English default.
        if (geo.countryCode) {
          const lang = languageForCountryCode(geo.countryCode);
          res.cookie("googtrans", `/en/${lang}`, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });
          res.cookie("jkk_country", geo.countryCode, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });
        }
      }
    } catch (e) {
      console.debug("Pre-paint language cookie lookup failed:", e);
    }
    next();
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Visitor geolocation — used by lib/analyticsTracker.ts for Traffic Analytics.
  app.get("/api/visitor-geo", async (req, res) => {
    const debugCountry = debugCountryOverride(req);
    if (debugCountry) {
      return res.json({ ip: "debug", country: debugCountry, countryCode: debugCountry });
    }
    const ip = clientIpFromRequest(req);
    if (!ip || isPrivateOrLoopbackIp(ip)) {
      return res.json({ ip: ip || null, country: null, countryCode: null });
    }
    const geo = await lookupGeoForIp(ip);
    res.json({ ip, ...geo });
  });

  // Visit duration — the browser reports how long it stayed on a page (via
  // sendBeacon, fired on tab-hide/unload) and we patch it onto that
  // pageview's row. Goes through supabaseAdmin (service-role key) rather
  // than a direct client-side update so this keeps working once
  // analytics_events' RLS is locked down to admin-only, same as every other
  // write path added since the Phase 1 security hardening.
  app.post("/api/track-duration", async (req, res) => {
    if (!supabaseAdmin) return res.status(200).json({ ok: false });
    const { id, duration } = req.body || {};
    const seconds = Math.round(Number(duration));
    if (typeof id !== "string" || !id || !Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) {
      return res.status(400).json({ error: "invalid" });
    }
    try {
      const { error } = await supabaseAdmin.from("analytics_events").update({ duration_seconds: seconds }).eq("id", id);
      if (error) return res.status(200).json({ ok: false, error: error.message });
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: "failed" });
    }
  });

  // ── Admin auth & user management API ─────────────────────────────────────
  // All of this reads/writes admin_users through supabaseAdmin (the SECRET
  // key client), never the public anon key — so locking admin_users' RLS down
  // to "deny everyone" can't break these routes.
  function adminSessionFromRow(row: any): AdminTokenPayload {
    return {
      id: row.id,
      email: row.email,
      isOwner: !!row.is_owner,
      fullAccess: !!row.full_access,
      permissions: Array.isArray(row.permissions) ? row.permissions : [],
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    };
  }
  function sessionPublic(payload: AdminTokenPayload) {
    return {
      id: payload.id,
      email: payload.email,
      isOwner: payload.isOwner,
      fullAccess: payload.fullAccess,
      permissions: payload.permissions,
    };
  }

  app.get("/api/admin/bootstrap-check", async (req, res) => {
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const { data, error } = await supabaseAdmin.from("admin_users").select("id").limit(1);
      if (error) {
        const missing =
          error.code === "42P01" ||
          error.message?.includes("Could not find the table") ||
          error.message?.includes("does not exist");
        return res.json({ tableMissing: missing, needsOwnerSetup: false });
      }
      res.json({ tableMissing: false, needsOwnerSetup: (data || []).length === 0 });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to check admin setup." });
    }
  });

  app.post("/api/admin/create-owner", async (req, res) => {
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!email || !email.includes("@")) return res.status(400).json({ error: "Enter a valid email address." });
      if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

      // Only allow this once — mirrors the old client-side "needsOwnerSetup"
      // gate, enforced here so it can't be replayed after the first owner exists.
      const { data: existing, error: existingError } = await supabaseAdmin.from("admin_users").select("id").limit(1);
      if (existingError) return res.status(500).json({ error: existingError.message });
      if ((existing || []).length > 0) {
        return res.status(409).json({ error: "An owner account already exists." });
      }

      const salt = generateSaltServer();
      const hash = hashPasswordServer(password, salt);
      const { data, error } = await supabaseAdmin
        .from("admin_users")
        .insert([
          {
            email,
            password_hash: hash,
            password_salt: salt,
            is_owner: true,
            full_access: true,
            permissions: [],
            status: "active",
          },
        ])
        .select()
        .single();

      if (error || !data) return res.status(500).json({ error: error?.message || "Failed to create the owner account." });

      const payload = adminSessionFromRow(data);
      res.json({ session: sessionPublic(payload), token: signAdminToken(payload) });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  app.post("/api/admin/login", async (req, res) => {
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!email || !password) return res.status(400).json({ error: "Enter your email and password." });

      const { data, error } = await supabaseAdmin.from("admin_users").select("*").eq("email", email).maybeSingle();
      if (error || !data) return res.status(401).json({ error: "Invalid email or password." });
      if (data.status === "disabled") {
        return res.status(403).json({ error: "This account has been disabled. Contact your site owner." });
      }

      const hash = hashPasswordServer(password, data.password_salt);
      if (hash !== data.password_hash) return res.status(401).json({ error: "Invalid email or password." });

      const payload = adminSessionFromRow(data);
      res.json({
        session: sessionPublic(payload),
        token: signAdminToken(payload),
        mustChangePassword: !!data.must_change_password,
      });
    } catch (e: any) {
      res.status(500).json({ error: "Failed to connect. Please try again." });
    }
  });

  app.post("/api/admin/change-password", async (req, res) => {
    const payload = requireAdmin(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const currentPassword = String(req.body?.currentPassword || "");
      const newPassword = String(req.body?.newPassword || "");
      if (newPassword.length < 8) return res.status(400).json({ error: "New password must be at least 8 characters." });

      // Always the caller's own row — taken from the verified token, never
      // from anything the client sends, so no one can change another admin's
      // password by passing a different id.
      const { data, error: fetchError } = await supabaseAdmin
        .from("admin_users")
        .select("password_hash, password_salt")
        .eq("id", payload.id)
        .single();
      if (fetchError || !data) return res.status(404).json({ error: "Could not verify your account. Please log in again." });

      const currentHash = hashPasswordServer(currentPassword, data.password_salt);
      if (currentHash !== data.password_hash) return res.status(401).json({ error: "Current password is incorrect." });

      const newSalt = generateSaltServer();
      const newHash = hashPasswordServer(newPassword, newSalt);
      const { error: updateError } = await supabaseAdmin
        .from("admin_users")
        .update({ password_hash: newHash, password_salt: newSalt, must_change_password: false })
        .eq("id", payload.id);
      if (updateError) return res.status(500).json({ error: updateError.message || "Failed to update password." });

      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    const payload = requireAdminManager(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const { data, error } = await supabaseAdmin
        .from("admin_users")
        .select("id, email, is_owner, full_access, permissions, status, created_at")
        .order("created_at", { ascending: true });
      if (error) return res.status(500).json({ error: error.message });
      res.json({
        admins: (data || []).map((row: any) => ({
          ...row,
          permissions: Array.isArray(row.permissions) ? row.permissions : [],
        })),
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to load admins." });
    }
  });

  app.post("/api/admin/users", async (req, res) => {
    const payload = requireAdminManager(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const fullAccess = !!req.body?.fullAccess;
      const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
      if (!email || !email.includes("@")) return res.status(400).json({ error: "Enter a valid email address." });
      if (!fullAccess && permissions.length === 0) {
        return res.status(400).json({ error: "Pick at least one tab, or switch on Full Access." });
      }

      const { data: dupe } = await supabaseAdmin.from("admin_users").select("id").eq("email", email).maybeSingle();
      if (dupe) return res.status(409).json({ error: "An admin with this email already exists." });

      const tempPassword = generateTempPasswordServer();
      const salt = generateSaltServer();
      const hash = hashPasswordServer(tempPassword, salt);

      const { error } = await supabaseAdmin.from("admin_users").insert([
        {
          email,
          password_hash: hash,
          password_salt: salt,
          is_owner: false,
          full_access: fullAccess,
          permissions: fullAccess ? [] : permissions,
          status: "active",
          must_change_password: true,
        },
      ]);
      if (error) return res.status(500).json({ error: error.message || "Failed to create the admin account." });

      res.json({ email, tempPassword });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  app.patch("/api/admin/users/:id", async (req, res) => {
    const payload = requireAdminManager(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const id = req.params.id;
      const fullAccess = !!req.body?.fullAccess;
      const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions : [];
      if (!fullAccess && permissions.length === 0) {
        return res.status(400).json({ error: "Pick at least one tab, or switch on Full Access." });
      }

      const { data: target } = await supabaseAdmin.from("admin_users").select("is_owner").eq("id", id).maybeSingle();
      if (!target) return res.status(404).json({ error: "Admin not found." });
      if (target.is_owner) return res.status(403).json({ error: "The owner's access can't be changed." });

      const { error } = await supabaseAdmin
        .from("admin_users")
        .update({ full_access: fullAccess, permissions: fullAccess ? [] : permissions })
        .eq("id", id);
      if (error) return res.status(500).json({ error: error.message || "Failed to update access." });

      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  app.patch("/api/admin/users/:id/status", async (req, res) => {
    const payload = requireAdminManager(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const id = req.params.id;
      const { data: target } = await supabaseAdmin.from("admin_users").select("is_owner, status").eq("id", id).maybeSingle();
      if (!target) return res.status(404).json({ error: "Admin not found." });
      if (target.is_owner) return res.status(403).json({ error: "The owner can't be disabled." });

      const nextStatus = target.status === "active" ? "disabled" : "active";
      const { error } = await supabaseAdmin.from("admin_users").update({ status: nextStatus }).eq("id", id);
      if (error) return res.status(500).json({ error: error.message || "Failed to update status." });

      res.json({ ok: true, status: nextStatus });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  app.delete("/api/admin/users/:id", async (req, res) => {
    const payload = requireAdminManager(req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const id = req.params.id;
      const { data: target } = await supabaseAdmin.from("admin_users").select("is_owner, email").eq("id", id).maybeSingle();
      if (!target) return res.status(404).json({ error: "Admin not found." });
      if (target.is_owner) return res.status(403).json({ error: "The owner can't be removed." });

      const { error } = await supabaseAdmin.from("admin_users").delete().eq("id", id);
      if (error) return res.status(500).json({ error: error.message || "Failed to remove admin." });

      res.json({ ok: true, email: target.email });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Something went wrong." });
    }
  });

  // ── Generic admin-write proxy ────────────────────────────────────────────
  // Every table below used to be world-writable (RLS "using (true)"), so
  // anyone with devtools could edit products, forge reviews, grant
  // themselves coins-reward settings, etc. straight from the browser. Admin
  // writes now go through here (service-role key, gated by the same admin
  // session token + per-tab permission the sidebar already enforces), while
  // RLS on these tables is tightened to public-read-only. Public SELECT (and
  // the few genuine public-submission inserts — reviews, testimonials) stay
  // as direct client-side Supabase calls; only writes an admin makes move
  // here. Table names are checked against this allowlist — never pass a
  // client-supplied table name straight into a query.
  const ADMIN_TABLE_CONFIG: Record<string, { tab: string; idColumn?: string }> = {
    products: { tab: "products" },
    coupons: { tab: "products" },
    service_categories: { tab: "services" },
    services: { tab: "services" },
    testimonials: { tab: "testimonials" },
    faqs: { tab: "faqs" },
    nav_menu_items: { tab: "nav_menus" },
    coin_settings: { tab: "products", idColumn: "currency" },
    orders: { tab: "orders" },
    reviews: { tab: "reviews" },
    analytics_events: { tab: "analytics" },
    site_settings: { tab: "appearance", idColumn: "key" },
    email_logs: { tab: "spiritual_requests" },
  };

  // How long a sent-email record sticks around before the retention sweep
  // (below, run after every insert) deletes it — keeps email_logs from
  // growing without bound. See services/emailLogService.ts for the reader.
  const EMAIL_LOG_RETENTION_DAYS = 90;

  // Mirrors canAccessAdminTab() exactly (lib/adminAuth.ts): owner/full-access
  // bypass everything, otherwise the specific tab must be in `permissions`.
  function requireTableAccess(table: string, req: express.Request, res: express.Response): AdminTokenPayload | null {
    // Checked in this order deliberately: authenticate first, so an
    // unauthenticated caller can't probe table names to discover the
    // allowlist (401 either way) before we even reveal whether the table is
    // configured at all.
    const payload = requireAdmin(req, res);
    if (!payload) return null;
    const config = ADMIN_TABLE_CONFIG[table];
    if (!config) {
      res.status(404).json({ error: "Unknown table." });
      return null;
    }
    const allowed = payload.isOwner || payload.fullAccess || payload.permissions.includes(config.tab);
    if (!allowed) {
      res.status(403).json({ error: "forbidden", message: "You don't have permission to manage this." });
      return null;
    }
    return payload;
  }

  app.get("/api/admin/db/:table", async (req, res) => {
    const payload = requireTableAccess(req.params.table, req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      let query = supabaseAdmin.from(req.params.table).select(String(req.query.select || "*"));
      // Simple range/equality filters, e.g. ?gte_created_at=...&lt_created_at=...
      for (const [key, value] of Object.entries(req.query)) {
        if (typeof value !== "string") continue;
        if (key.startsWith("gte_")) query = query.gte(key.slice(4), value);
        else if (key.startsWith("lte_")) query = query.lte(key.slice(4), value);
        else if (key.startsWith("gt_")) query = query.gt(key.slice(3), value);
        else if (key.startsWith("lt_")) query = query.lt(key.slice(3), value);
        else if (key.startsWith("eq_")) query = query.eq(key.slice(3), value);
      }
      if (typeof req.query.order === "string") {
        const [col, dir] = req.query.order.split(".");
        query = query.order(col, { ascending: dir !== "desc" });
      }
      if (typeof req.query.limit === "string") query = query.limit(Number(req.query.limit));
      const { data, error } = await query;
      if (error) return res.status(500).json({ error: error.message, code: error.code });
      res.json({ data });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to load rows." });
    }
  });

  app.post("/api/admin/db/:table", async (req, res) => {
    const payload = requireTableAccess(req.params.table, req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const rows = Array.isArray(req.body) ? req.body : [req.body];
      const { data, error } = await supabaseAdmin.from(req.params.table).insert(rows).select();
      if (error) return res.status(500).json({ error: error.message, code: error.code });
      res.json({ data });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to create row." });
    }
  });

  app.post("/api/admin/db/:table/upsert", async (req, res) => {
    const payload = requireTableAccess(req.params.table, req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const { rows, onConflict } = req.body || {};
      const { data, error } = await supabaseAdmin
        .from(req.params.table)
        .upsert(rows, onConflict ? { onConflict } : undefined)
        .select();
      if (error) return res.status(500).json({ error: error.message, code: error.code });
      res.json({ data });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to save rows." });
    }
  });

  app.patch("/api/admin/db/:table/:id", async (req, res) => {
    const payload = requireTableAccess(req.params.table, req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const idColumn = ADMIN_TABLE_CONFIG[req.params.table].idColumn || "id";
      const { data, error } = await supabaseAdmin
        .from(req.params.table)
        .update(req.body)
        .eq(idColumn, req.params.id)
        .select();
      if (error) return res.status(500).json({ error: error.message, code: error.code });
      res.json({ data });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to update row." });
    }
  });

  app.delete("/api/admin/db/:table/:id", async (req, res) => {
    const payload = requireTableAccess(req.params.table, req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const idColumn = ADMIN_TABLE_CONFIG[req.params.table].idColumn || "id";
      const { error } = await supabaseAdmin.from(req.params.table).delete().eq(idColumn, req.params.id);
      if (error) return res.status(500).json({ error: error.message, code: error.code });
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to delete row." });
    }
  });

  // Logs one sent email from the "Email this requester" composer (Admin >
  // Spiritual Requests). A dedicated endpoint rather than the generic
  // /api/admin/db/:table insert above because it also runs a retention
  // sweep right after writing — reads still go through the generic GET
  // proxy (?eq_to_email=...&order=created_at.desc&limit=...), which already
  // supports everything that needs.
  app.post("/api/admin/email-logs", async (req, res) => {
    const payload = requireTableAccess("email_logs", req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const { to, cc, bcc, subject, bodyPreview, senderName, attachmentNames, status, errorMessage } = req.body || {};
      if (!to || !subject) {
        return res.status(400).json({ error: "missing_fields", message: "Missing recipient or subject." });
      }

      const { error } = await supabaseAdmin.from("email_logs").insert([
        {
          to_email: to,
          cc: cc || null,
          bcc: bcc || null,
          subject,
          body_preview: bodyPreview || null,
          sender_name: senderName || null,
          attachment_names: Array.isArray(attachmentNames) ? attachmentNames : [],
          status: status || "sent",
          error_message: errorMessage || null,
        },
      ]);
      if (error) return res.status(500).json({ error: error.message, code: error.code });

      const cutoff = new Date(Date.now() - EMAIL_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
      supabaseAdmin
        .from("email_logs")
        .delete()
        .lt("created_at", cutoff)
        .then(({ error: pruneError }) => {
          if (pruneError) console.warn("Failed to prune old email logs:", pruneError.message);
        });

      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to log email." });
    }
  });

  // Credits Noor Coins to a customer's ledger when an admin manually marks a
  // JazzCash/Safepay order "Paid" (OrdersTab.tsx) — unlike the customer's own
  // checkout-time credit (CartPage.tsx, where auth.uid() === the ledger row's
  // own user_id), the admin here is crediting someone ELSE's ledger, which
  // noor_coin_ledger's "auth.uid() = user_id" RLS policy always denies from
  // the browser. Needs the service-role key, same guard against double-
  // crediting as the original client-side version had.
  app.post("/api/admin/credit-order-coins", async (req, res) => {
    const payload = requireTableAccess("orders", req, res);
    if (!payload) return;
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const orderId = String(req.body?.orderId || "");
      const userId = String(req.body?.userId || "");
      const coins = Number(req.body?.coins || 0);
      if (!orderId || !userId || coins <= 0) return res.json({ ok: true });

      const { data: existing } = await supabaseAdmin
        .from("noor_coin_ledger")
        .select("id")
        .eq("order_id", orderId)
        .eq("type", "earn")
        .maybeSingle();
      if (existing) return res.json({ ok: true, alreadyCredited: true });

      const { error } = await supabaseAdmin.from("noor_coin_ledger").insert([
        { user_id: userId, order_id: orderId, type: "earn", amount: coins, note: `Earned on order ${orderId}` },
      ]);
      if (error) return res.status(500).json({ error: error.message });
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to credit coins." });
    }
  });

  // Recomputes a product's average rating/review_count from its visible
  // reviews. Deliberately public/unauthenticated (not under /api/admin/*):
  // it's triggered right after an anonymous visitor submits a product
  // review, needs to write to `products`, and only ever recalculates from
  // data already in the database — the client can't pass arbitrary rating
  // values through it, so it's safe without an admin session.
  app.post("/api/recompute-product-rating", async (req, res) => {
    if (!supabaseAdmin) return res.status(500).json({ error: "Server is missing Supabase credentials." });
    try {
      const productId = String(req.body?.productId || "");
      if (!productId) return res.status(400).json({ error: "productId is required." });
      const { data } = await supabaseAdmin.from("reviews").select("rating").eq("product_id", productId).eq("status", "visible");
      const rows = data || [];
      const count = rows.length;
      const rating =
        count > 0 ? Math.round((rows.reduce((sum: number, r: any) => sum + (r.rating || 0), 0) / count) * 10) / 10 : null;
      await supabaseAdmin.from("products").update({ rating, review_count: count }).eq("id", productId);
      res.json({ rating, reviewCount: count });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to recompute rating." });
    }
  });

  // Store settings API (Categories, Hero, Flash deal, etc.)
  app.get("/api/store-settings", (req, res) => {
    try {
      if (fs.existsSync(SETTINGS_FILE_PATH)) {
        const data = fs.readFileSync(SETTINGS_FILE_PATH, "utf-8");
        return res.json(JSON.parse(data));
      }
      res.json({});
    } catch (err: any) {
      console.warn("Failed to read storeSettings.json:", err.message);
      res.status(500).json({ error: "Failed to read store settings" });
    }
  });

  app.post("/api/store-settings", (req, res) => {
    try {
      const settings = req.body;
      const dataDir = path.dirname(SETTINGS_FILE_PATH);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(SETTINGS_FILE_PATH, JSON.stringify(settings, null, 2), "utf-8");
      res.json({ success: true, settings });
    } catch (err: any) {
      console.warn("Failed to save storeSettings.json:", err.message);
      res.status(500).json({ error: "Failed to save store settings" });
    }
  });

  // Store products API
  app.get("/api/store-products", (req, res) => {
    try {
      if (fs.existsSync(PRODUCTS_FILE_PATH)) {
        const data = fs.readFileSync(PRODUCTS_FILE_PATH, "utf-8");
        return res.json(JSON.parse(data));
      }
      res.json([]);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to read store products" });
    }
  });

  app.post("/api/store-products", (req, res) => {
    try {
      const products = req.body;
      const dataDir = path.dirname(PRODUCTS_FILE_PATH);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      fs.writeFileSync(PRODUCTS_FILE_PATH, JSON.stringify(products, null, 2), "utf-8");
      res.json({ success: true, count: Array.isArray(products) ? products.length : 0 });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to save store products" });
    }
  });

  // Resolve a shortened social-media share link (e.g. TikTok's vm.tiktok.com
  // or tiktok.com/t/... links) to its final canonical URL. Done server-side
  // because the browser can't follow a cross-origin redirect chain itself
  // (no CORS headers on these redirect hops), so the editor's video-embed
  // feature would otherwise be unable to find the video ID in a short link.
  app.post("/api/resolve-url", async (req, res) => {
    try {
      const { url } = req.body || {};
      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "Missing url" });
      }
      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });
      res.json({ url: response.url || url });
    } catch (err: any) {
      console.warn("Failed to resolve URL:", err.message);
      res.status(500).json({ error: "Failed to resolve URL" });
    }
  });

  // Safepay API routing - Create a tracker to initiate payment
  app.post("/api/safepay/create-tracker", async (req, res) => {
    try {
      let { amount, currency = "PKR", environment = "sandbox" } = req.body;
      const secretKey = process.env.SAFEPAY_SECRET_KEY || "0896abe5b456c3aae0ce02b5fd25ac9ff8c4c183342d00cdee304e9f0ff9827f";
      const clientKey = process.env.VITE_SAFEPAY_PUBLIC_KEY || "sec_710ff60e-c2b7-469f-8aa3-8ff149f5c8fb";
      
      if (!secretKey) {
        return res.status(500).json({ error: "Safepay Secret Key not configured on the server." });
      }

      environment = String(environment).toLowerCase();
      if (environment !== 'production') environment = 'sandbox';

      const baseUrl = environment === "production" 
        ? "https://api.getsafepay.com" 
        : "https://sandbox.api.getsafepay.com";

      // 1. Authenticate / Create Tracker via Safepay API
      // Reference: https://docs.getsafepay.com/
      const trackerResponse = await fetch(`${baseUrl}/order/v1/init`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-SFPY-MERCHANT-SECRET": secretKey
        },
        body: JSON.stringify({
          client: clientKey,
          amount: amount,
          currency: currency,
          environment: environment
        })
      });

      if (!trackerResponse.ok) {
        const errorData = await trackerResponse.text();
        console.warn("Safepay API Error:", errorData);
        return res.status(trackerResponse.status).json({
          error: "Failed to create Safepay tracker",
          details: errorData
        });
      }

      const trackerData = await trackerResponse.json();
      res.json(trackerData);
    } catch (error: any) {
      console.warn("Payment initiation error:", error);
      res.status(500).json({ error: "Failed to initiate payment", details: error.message });
    }
  });

  // Admin > Email campaign sender, and the per-request "Email this
  // requester" composer under Spiritual Requests — sends server-side (via
  // sendOneEmail: direct Gmail SMTP when configured, else the Apps Script
  // relay) so we can read the real per-recipient result, which the browser
  // can't when posting straight to the old relay (`mode: 'no-cors'`).
  app.post("/api/send-campaign-email", async (req, res) => {
    try {
      const { recipients, subject, html, senderName } = req.body || {};
      if (!Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ error: "no_recipients", message: "No recipients provided." });
      }
      if (!subject || !html) {
        return res.status(400).json({ error: "missing_fields", message: "Missing subject or email body." });
      }

      const results: EmailRelayResult[] = [];
      for (const recipient of recipients) {
        const result = await sendOneEmail(String(recipient), subject, html, senderName);
        results.push(result);
        // Small pacing delay — stays well within rate limits for either
        // send path on a single campaign.
        await new Promise((r) => setTimeout(r, 150));
      }

      const failed = results.filter((r) => !r.ok);
      res.json({
        total: results.length,
        sent: results.length - failed.length,
        failedCount: failed.length,
        failed: failed.slice(0, 50),
      });
    } catch (err: any) {
      console.warn("Campaign email send error:", err.message);
      res.status(500).json({ error: "send_failed", message: err.message });
    }
  });

  // Lets the "Email this requester" composer know upfront whether Cc/Bcc and
  // attachments will actually work, so it can hide/disable those controls
  // instead of letting an admin fill them in and have them silently vanish
  // when only the Apps Script relay fallback is available.
  app.get("/api/email-capabilities", (_req, res) => {
    res.json({ viaGmail: !!getGmailTransporter() });
  });

  // Admin > Spiritual Requests "Email this requester" composer — a single,
  // richer send (Cc/Bcc + file attachments) that the bulk campaign endpoint
  // above intentionally doesn't support. Attachments and Cc/Bcc only work
  // over direct Gmail SMTP (nodemailer); the Apps Script relay fallback has
  // no way to carry them, so when that path is used they're silently
  // dropped and `droppedExtras` tells the client so it can say so.
  app.post("/api/send-request-email", async (req, res) => {
    try {
      const { to, cc, bcc, subject, html, senderName, attachments } = req.body || {};
      if (!to || typeof to !== "string") {
        return res.status(400).json({ ok: false, error: "missing_recipient", message: "No recipient provided." });
      }
      if (!subject || !html) {
        return res.status(400).json({ ok: false, error: "missing_fields", message: "Missing subject or email body." });
      }

      const transporter = getGmailTransporter();
      const extrasRequested = !!(cc || bcc || (Array.isArray(attachments) && attachments.length > 0));

      if (transporter) {
        const user = process.env.GMAIL_USER!;
        try {
          const mailAttachments = Array.isArray(attachments)
            ? attachments
                .filter((a: any) => a && a.filename && a.contentBase64)
                .map((a: any) => ({
                  filename: String(a.filename),
                  content: Buffer.from(String(a.contentBase64), "base64"),
                  contentType: a.contentType || undefined,
                }))
            : [];

          await transporter.sendMail({
            from: senderName ? `"${senderName}" <${user}>` : user,
            to,
            cc: cc || undefined,
            bcc: bcc || undefined,
            subject,
            html,
            attachments: mailAttachments,
          });
          return res.json({ ok: true, viaGmail: true });
        } catch (err: any) {
          return res.status(502).json({ ok: false, viaGmail: true, message: err.message || "Gmail send failed" });
        }
      }

      const result = await relaySendOne(to, subject, html, senderName);
      return res.json({
        ok: result.ok,
        viaGmail: false,
        message: result.message,
        droppedExtras: extrasRequested,
      });
    } catch (err: any) {
      console.warn("Request email send error:", err.message);
      res.status(500).json({ ok: false, error: "send_failed", message: err.message });
    }
  });

  // AI chat widget — proxies to Gemini so the API key stays server-side.
  app.post("/api/chat", async (req, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        return res.status(503).json({
          error: "not_configured",
          message: "The chat assistant isn't set up yet. Please reach out via WhatsApp or the Contact page.",
        });
      }

      const { messages } = req.body || {};
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "Missing messages" });
      }

      const contents = messages
        .filter((m: any) => m && typeof m.text === "string" && m.text.trim())
        .map((m: any) => ({
          role: m.role === "bot" ? "model" : "user",
          parts: [{ text: String(m.text).slice(0, 4000) }],
        }));

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: { systemInstruction: CHAT_SYSTEM_INSTRUCTION },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: "empty_response", message: "Sorry, I couldn't come up with a reply. Please try again." });
      }

      res.json({ reply });
    } catch (err: any) {
      console.warn("Chat endpoint error:", err.message);
      res.status(500).json({
        error: "chat_failed",
        message: "Sorry, something went wrong. Please try again or contact us on WhatsApp.",
      });
    }
  });

  // Vite middleware for development — imported dynamically, and only in this
  // branch, so a production install (`npm install --omit=dev`) never needs
  // vite (a devDependency) just to satisfy a module that's resolved but
  // never used outside local dev.
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });

    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: { server }
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Provide a fallback for React Router in a single-page application
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

startServer();
