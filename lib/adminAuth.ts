// Admin panel authentication & per-tab permissions helpers.
//
// Admin accounts live in the `admin_users` Supabase table (see the SQL shown
// in Admin > Database Setup / the login screen if it's missing). Passwords
// are never stored in plain text: each row has a random `password_salt` and
// a `password_hash` = SHA-256(salt + ":" + password), computed with the
// browser's built-in Web Crypto API so no extra dependency is needed.

export const ADMIN_SESSION_KEY = "sacred_admin_session";

// How long an admin stays logged in before the login form is required again.
export const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface AdminSession {
  id: string;
  email: string;
  isOwner: boolean;
  fullAccess: boolean;
  permissions: string[];
  // Signed server-issued token (see server.ts's signAdminToken) — sent as
  // "Authorization: Bearer <token>" on every /api/admin/* request so the
  // server can verify who's calling without trusting anything else the
  // client sends.
  token: string;
  // Epoch ms after which this saved session is no longer honored.
  expiresAt?: number;
}

// One entry per admin tab that can be individually granted to a non-owner admin.
// Keep this in sync with the `activeTab` union and sidebar nav in pages/Admin.tsx.
export const ADMIN_TAB_OPTIONS: { key: string; label: string }[] = [
  { key: "analytics", label: "Traffic Analytics" },
  { key: "blog", label: "Manage Blog" },
  { key: "products", label: "Manage Products" },
  { key: "orders", label: "Manage Orders" },
  { key: "services", label: "Manage Services" },
  { key: "duaa", label: "Manage Duaa" },
  { key: "pray_community", label: "Pray Community" },
  { key: "donations", label: "Donations & Sadaqah" },
  { key: "spiritual_requests", label: "Spiritual Solution Requests" },
  { key: "sections", label: "Page Sections" },
  { key: "pages", label: "Pages" },
  { key: "testimonials", label: "Happy Clients" },
  { key: "faqs", label: "FAQs" },
  { key: "reviews", label: "Product Reviews" },
  { key: "banners", label: "Home Banners" },
  { key: "nav_menus", label: "Nav Menus" },
  { key: "appearance", label: "Widget" },
  { key: "users", label: "Users" },
  { key: "email", label: "Email" },
  { key: "database", label: "Database Setup" },
  { key: "trash", label: "Trash" },
];

export function canAccessAdminTab(session: AdminSession | null, tab: string): boolean {
  if (!session) return false;
  // Every admin — regardless of granted tabs — can always reach Settings
  // (it's where they change their own password).
  if (tab === "settings") return true;
  if (session.isOwner || session.fullAccess) return true;
  return session.permissions.includes(tab);
}

export function firstAccessibleTab(session: AdminSession | null): string {
  if (!session) return "analytics";
  if (session.isOwner || session.fullAccess) return "analytics";
  const first = ADMIN_TAB_OPTIONS.find((t) => session.permissions.includes(t.key));
  return first ? first.key : "blog";
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${password}`);
}

export function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Avoids visually-ambiguous characters (0/O, 1/l/I) since this is often read
// aloud or retyped from an email.
export function generateTempPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  let out = "";
  for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
  return out;
}

export function loadAdminSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as AdminSession;
    // No expiry recorded (a session saved before this check existed) or it has
    // lapsed — treat as logged out rather than honoring it forever.
    if (!session.expiresAt || Date.now() > session.expiresAt) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveAdminSession(session: AdminSession) {
  if (typeof window === "undefined") return;
  const withExpiry: AdminSession = { ...session, expiresAt: Date.now() + ADMIN_SESSION_TTL_MS };
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(withExpiry));
}

// Thin wrapper around fetch for the /api/admin/* routes: attaches the
// session token (if any) as a Bearer header and throws with the server's
// error message on failure, so callers can keep their existing try/catch
// shape from when these were direct Supabase calls.
export async function adminApiFetch(path: string, options: { method?: string; body?: unknown; token?: string } = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(path, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data?.error || data?.message || "Request failed.");
    // Several admin components branch on the Postgres error code (e.g. 42P01
    // for "table doesn't exist yet") the way they always did with direct
    // supabase-js calls — preserved here so that logic keeps working.
    if (data?.code) err.code = data.code;
    throw err;
  }
  return data;
}

// Convenience wrappers around the generic /api/admin/db/:table proxy
// (server.ts) — the write-side replacement for calling supabase.from(table)
// directly, now that catalog/orders/reviews/analytics writes require an
// admin session. Reads of these tables are still public and can stay as
// direct supabase.from(table).select(...) calls; only insert/update/
// upsert/delete need to move to these.
export const adminDb = {
  list: (
    table: string,
    token: string,
    opts: { order?: string; limit?: number; filters?: Record<string, string> } = {},
  ) => {
    const params = new URLSearchParams();
    if (opts.order) params.set("order", opts.order);
    if (opts.limit) params.set("limit", String(opts.limit));
    // Keys like "gte_created_at" / "lt_created_at" / "eq_status" map straight
    // to the matching supabase-js filter on the server (see server.ts).
    Object.entries(opts.filters || {}).forEach(([k, v]) => params.set(k, v));
    const qs = params.toString();
    return adminApiFetch(`/api/admin/db/${table}${qs ? `?${qs}` : ""}`, { token }).then((r) => r.data);
  },
  insert: (table: string, rows: unknown[], token: string) =>
    adminApiFetch(`/api/admin/db/${table}`, { method: "POST", token, body: rows }),
  upsert: (table: string, rows: unknown[], token: string, onConflict?: string) =>
    adminApiFetch(`/api/admin/db/${table}/upsert`, { method: "POST", token, body: { rows, onConflict } }),
  update: (table: string, id: string, values: Record<string, unknown>, token: string) =>
    adminApiFetch(`/api/admin/db/${table}/${encodeURIComponent(id)}`, { method: "PATCH", token, body: values }),
  remove: (table: string, id: string, token: string) =>
    adminApiFetch(`/api/admin/db/${table}/${encodeURIComponent(id)}`, { method: "DELETE", token }),
};

export function clearAdminSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ADMIN_SESSION_KEY);
  // Clean up the old pre-accounts flag too, if still present from before this upgrade.
  localStorage.removeItem("sacred_admin_logged_in");
}

export const ADMIN_USERS_TABLE_SQL = `-- ADMIN USERS TABLE SETUP (admin login + per-tab permissions)
create table if not exists public.admin_users (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  email text not null unique,
  password_hash text not null,
  password_salt text not null,
  is_owner boolean default false,
  full_access boolean default false,
  permissions jsonb default '[]'::jsonb,
  status text default 'active',
  must_change_password boolean default false
);
alter table public.admin_users enable row level security;
-- Deliberately no policies: RLS with zero policies denies the anon/authenticated
-- keys entirely. Only the server's SECRET key (server.ts, via /api/admin/*)
-- can read or write this table — it bypasses RLS. Never add a permissive
-- policy here; that would let anyone with devtools read password hashes again.
drop policy if exists "Enable all access for all users" on public.admin_users;
`;

// Records of emails sent from Admin > Spiritual Requests' "Email this
// requester" composer (see services/emailLogService.ts). Locked down the
// same way admin_users is above — zero RLS policies, so the public anon key
// can't read a single row of it — because every row here carries a real
// person's email address and a preview of what was said to them. Reached
// only through server.ts's /api/admin/db/email_logs (reads) and
// /api/admin/email-logs (writes, which also runs the 90-day retention
// sweep), both gated behind an admin session the same way orders/reviews/
// analytics_events already are.
export const EMAIL_LOGS_TABLE_SQL = `-- EMAIL LOGS TABLE SETUP (records of emails sent from Admin > Spiritual Requests)
create table if not exists public.email_logs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  to_email text not null,
  cc text,
  bcc text,
  subject text not null,
  body_preview text,
  sender_name text,
  attachment_names jsonb default '[]'::jsonb,
  status text not null default 'sent',
  error_message text
);
create index if not exists email_logs_to_email_idx on public.email_logs (to_email);
create index if not exists email_logs_created_at_idx on public.email_logs (created_at);
alter table public.email_logs enable row level security;
-- Deliberately no policies: RLS with zero policies denies the anon/authenticated
-- keys entirely. Only the server's SECRET key (server.ts, via /api/admin/*)
-- can read or write this table — it bypasses RLS. Never add a permissive
-- policy here; that would expose every requester's email address and
-- message history to anyone with the public anon key.
drop policy if exists "Enable all access for all users" on public.email_logs;
`;
