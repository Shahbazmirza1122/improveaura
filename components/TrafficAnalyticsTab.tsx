import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  TrendingUp,
  Eye,
  Users,
  Bot,
  UserCheck,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Search,
  Facebook,
  Instagram,
  Youtube,
  Twitter,
  Linkedin,
  MessageCircle,
  ExternalLink,
  Database,
  Loader2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  SlidersHorizontal,
  ArrowUpRight,
  ArrowDownRight,
  Music2,
  Images,
  FileText,
  ChevronDown,
  CalendarRange,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { getStoreSettings, saveStoreSettings, type TrackingIntegrations } from "../data/storeSettings";
import { extractGa4MeasurementId, extractGtmContainerId, extractMetaContent } from "../lib/trackingIds";
import { adminDb } from "../lib/adminAuth";
import { useAdminSession } from "../context/AdminSessionContext";

interface AnalyticsEvent {
  id: string;
  created_at: string;
  path: string | null;
  referrer: string | null;
  source: string | null;
  source_category: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  is_bot: boolean | null;
  visitor_id: string | null;
  session_id: string | null;
  ip_address?: string | null;
  country?: string | null;
  country_code?: string | null;
  duration_seconds?: number | null;
}

interface TrafficAnalyticsTabProps {
  onNotification?: (message: string) => void;
}

const RANGE_OPTIONS: { key: string; label: string }[] = [
  { key: "custom", label: "Custom Selection" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
];

// The real route is always /blog/<uuid> (BlogPostPage only matches by id),
// so navigation always uses the real path — this just builds a readable
// label to DISPLAY instead of the raw UUID, e.g.
// "/blog/current-affairs-in-the-usa-december-2026" for a post titled
// "Current Affairs in the USA: December 2026."
function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || seconds < 0) return "—";
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

// Local calendar date as YYYY-MM-DD — not d.toISOString().slice(0, 10), which
// converts to UTC first and can land on the wrong day depending on the
// viewer's timezone offset (e.g. midnight local time can still be "yesterday"
// in UTC), shifting both the date-input value and the chart's day buckets.
function toInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Fixed brand -> categorical-slot assignment, so a source's color never
// changes just because its rank (by count) changed between date ranges.
const CATEGORICAL = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"];
const SOURCE_COLOR_ORDER = ["Direct", "Google", "Facebook", "Instagram", "Bing", "YouTube", "X (Twitter)", "TikTok"];
const NEUTRAL_INK = "#898781";

function colorForSource(name: string): string {
  const idx = SOURCE_COLOR_ORDER.indexOf(name);
  return idx >= 0 ? CATEGORICAL[idx] : NEUTRAL_INK;
}

const SOURCE_ICONS: Record<string, React.ElementType> = {
  Google: Search,
  Bing: Search,
  Yahoo: Search,
  DuckDuckGo: Search,
  Baidu: Search,
  Yandex: Search,
  Facebook: Facebook,
  Instagram: Instagram,
  YouTube: Youtube,
  "X (Twitter)": Twitter,
  LinkedIn: Linkedin,
  WhatsApp: MessageCircle,
  Telegram: MessageCircle,
  Direct: Globe,
};

function iconForSource(name: string): React.ElementType {
  return SOURCE_ICONS[name] || Globe;
}

const DEVICE_ICONS: Record<string, React.ElementType> = {
  Desktop: Monitor,
  Mobile: Smartphone,
  Tablet: Tablet,
};

const ANALYTICS_TABLE_SQL = `create table if not exists public.analytics_events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  path text,
  referrer text,
  source text,
  source_category text,
  device text,
  browser text,
  os text,
  is_bot boolean default false,
  visitor_id text,
  session_id text,
  user_agent text
);
alter table public.analytics_events enable row level security;
drop policy if exists "Enable all access for all users" on public.analytics_events;
create policy "Enable all access for all users" on public.analytics_events for all using (true) with check (true);
create index if not exists analytics_events_created_at_idx on public.analytics_events (created_at desc);
-- Visitor IP + country (added so Traffic Analytics can show, per blog post,
-- how many visitors came from where). Safe to re-run any time, including on
-- a table created before these columns existed.
alter table public.analytics_events add column if not exists ip_address text;
alter table public.analytics_events add column if not exists country text;
alter table public.analytics_events add column if not exists country_code text;
-- How long (in seconds) the visitor stayed on that page — reported by the
-- browser when it leaves/hides the tab, so it's filled in a moment after
-- the pageview row itself is inserted.
alter table public.analytics_events add column if not exists duration_seconds integer;`;

// Just the three new columns, for a site that already has analytics_events
// set up from before this feature existed and only needs the upgrade.
const GEO_COLUMNS_SQL = `alter table public.analytics_events add column if not exists ip_address text;
alter table public.analytics_events add column if not exists country text;
alter table public.analytics_events add column if not exists country_code text;`;

// Just the duration column, for a site that already has ip/country tracking
// set up and only needs the time-on-page upgrade.
const DURATION_COLUMN_SQL = `alter table public.analytics_events add column if not exists duration_seconds integer;`;

interface IntegrationConfig {
  key: keyof TrackingIntegrations;
  name: string;
  description: string;
  placeholder: string;
  icon: React.ElementType;
  learnMoreUrl: string;
  helpText: string;
}

const INTEGRATIONS: IntegrationConfig[] = [
  {
    key: "gaMeasurementId",
    name: "Google Analytics 4",
    description: "Full visitor analytics, audiences, and conversion tracking in Google's own dashboard.",
    placeholder: "G-XXXXXXXXXX",
    icon: TrendingUp,
    learnMoreUrl: "https://analytics.google.com/",
    helpText: "Paste the Measurement ID from GA4 > Admin > Data Streams.",
  },
  {
    key: "gtmContainerId",
    name: "Google Tag Manager",
    description: "Manage every tracking tag (ads, pixels, custom events) from one place, without new deploys.",
    placeholder: "GTM-XXXXXXX",
    icon: SlidersHorizontal,
    learnMoreUrl: "https://tagmanager.google.com/",
    helpText: "Paste the Container ID shown on your workspace overview.",
  },
  {
    key: "searchConsoleVerification",
    name: "Google Search Console",
    description: "See what people search to find you, your indexing status, and crawl errors — essential for SEO.",
    placeholder: "Paste just the content= value",
    icon: Search,
    learnMoreUrl: "https://search.google.com/search-console",
    helpText: "Add your property, choose the \"HTML tag\" verification method, and paste only the content= value here.",
  },
  {
    key: "bingVerificationCode",
    name: "Bing Webmaster Tools",
    description: "Tracks your visibility on Bing & Yahoo search, plus free backlink and SEO health reports.",
    placeholder: "Paste just the content= value",
    icon: Search,
    learnMoreUrl: "https://www.bing.com/webmasters",
    helpText: "Choose the \"HTML Meta Tag\" verification option and paste only the content= value here.",
  },
  {
    key: "clarityProjectId",
    name: "Microsoft Clarity",
    description: "Free heatmaps & session recordings — watch exactly how real visitors use your site.",
    placeholder: "Project ID",
    icon: Eye,
    learnMoreUrl: "https://clarity.microsoft.com/",
    helpText: "Create a free project at clarity.microsoft.com and paste its Project ID.",
  },
  {
    key: "metaPixelId",
    name: "Meta Pixel (Facebook & Instagram)",
    description: "Track visitors arriving from Facebook & Instagram and build retargeting audiences.",
    placeholder: "Pixel ID",
    icon: Facebook,
    learnMoreUrl: "https://business.facebook.com/events_manager",
    helpText: "Find your Pixel ID in Meta Events Manager.",
  },
  {
    key: "tiktokPixelId",
    name: "TikTok Pixel",
    description: "Track visitors arriving from TikTok and measure ad performance.",
    placeholder: "Pixel ID",
    icon: Music2,
    learnMoreUrl: "https://ads.tiktok.com/",
    helpText: "Find your Pixel ID in TikTok Ads Manager > Assets > Events.",
  },
  {
    key: "pinterestTagId",
    name: "Pinterest Tag",
    description: "Track visitors arriving from Pinterest pins and boards.",
    placeholder: "Tag ID",
    icon: Images,
    learnMoreUrl: "https://ads.pinterest.com/",
    helpText: "Find your Tag ID in Pinterest Ads Manager > Conversion Tags.",
  },
];

const TrafficAnalyticsTab: React.FC<TrafficAnalyticsTabProps> = ({ onNotification }) => {
  const session = useAdminSession();
  const [subTab, setSubTab] = useState<"overview" | "integrations">("overview");
  const [rangeKey, setRangeKey] = useState<string>("30d");
  const [customFrom, setCustomFrom] = useState<string>("");
  const [customTo, setCustomTo] = useState<string>("");
  // Draft values for the inline date inputs — only committed to customFrom/
  // customTo (which actually drive the fetched range) when Apply is clicked,
  // so typing/picking a date doesn't refetch on every keystroke.
  const [draftFrom, setDraftFrom] = useState<string>("");
  const [draftTo, setDraftTo] = useState<string>("");
  const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
  const rangeMenuRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [previousEvents, setPreviousEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedGeoSql, setCopiedGeoSql] = useState(false);
  const [copiedDurationSql, setCopiedDurationSql] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [expandedBlogPath, setExpandedBlogPath] = useState<string | null>(null);
  const [blogVisitorFilter, setBlogVisitorFilter] = useState<"all" | "human" | "bot">("all");
  const [pagesSubTab, setPagesSubTab] = useState<"top" | "sources" | "blog">("sources");

  useEffect(() => {
    if (!rangeMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (rangeMenuRef.current && !rangeMenuRef.current.contains(e.target as Node)) {
        setRangeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [rangeMenuOpen]);

  const selectRange = (key: string) => {
    setRangeKey(key);
    setRangeMenuOpen(false);
    if (key === "custom") {
      let from = customFrom;
      let to = customTo;
      if (!from || !to) {
        const today = new Date();
        to = toInputDate(today);
        from = toInputDate(new Date(today.getTime() - 6 * 86400000));
        setCustomFrom(from);
        setCustomTo(to);
      }
      setDraftFrom(from);
      setDraftTo(to);
    }
  };

  const applyCustomRange = () => {
    if (!draftFrom || !draftTo) return;
    setCustomFrom(draftFrom);
    setCustomTo(draftTo);
  };

  const resolvedRange = useMemo(() => {
    const now = new Date();
    if (rangeKey === "yesterday") {
      const end = startOfDay(now);
      const start = new Date(end.getTime() - 86400000);
      return { start, end };
    }
    if (rangeKey === "custom") {
      if (!customFrom || !customTo) return null;
      const start = startOfDay(new Date(customFrom));
      const end = new Date(startOfDay(new Date(customTo)).getTime() + 86400000);
      if (end <= start) return null;
      return { start, end };
    }
    const days = rangeKey === "7d" ? 7 : rangeKey === "90d" ? 90 : 30;
    return { start: new Date(now.getTime() - days * 86400000), end: now };
  }, [rangeKey, customFrom, customTo]);

  const currentLabel = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.label || "Select range";

  // Guards against a slower, older request (e.g. a background poll) overwriting
  // state after a newer one (e.g. the user clicking Refresh) has already landed.
  const requestIdRef = useRef(0);

  const fetchEvents = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!resolvedRange || !session) {
        setEvents([]);
        setPreviousEvents([]);
        setLoading(false);
        return;
      }
      const myRequestId = ++requestIdRef.current;
      const { start, end } = resolvedRange;
      // Silent (polling) refreshes skip the loading skeleton — only a manual
      // Refresh click or an actual range change should blank the dashboard.
      if (!opts?.silent) setLoading(true);
      const duration = end.getTime() - start.getTime();
      const prevStart = new Date(start.getTime() - duration).toISOString();

      try {
        // Goes through the admin proxy (service-role key): analytics_events'
        // RLS denies SELECT to the public anon key entirely now, so visitor
        // traffic data isn't scrapeable, and this is the only way the admin
        // panel itself can still read it.
        const data = await adminDb.list("analytics_events", session.token, {
          order: "created_at.asc",
          limit: 10000,
          filters: { gte_created_at: prevStart, lt_created_at: end.toISOString() },
        });

        if (requestIdRef.current !== myRequestId) return;
        setTableMissing(false);
        const all = (data || []) as AnalyticsEvent[];
        setEvents(all.filter((e) => new Date(e.created_at).getTime() >= start.getTime()));
        setPreviousEvents(all.filter((e) => new Date(e.created_at).getTime() < start.getTime()));
      } catch (e: any) {
        if (requestIdRef.current !== myRequestId) return;
        const missing = String(e?.code) === "42P01" || String(e?.message || "").includes("does not exist");
        setTableMissing(missing);
        setEvents([]);
        setPreviousEvents([]);
      } finally {
        if (requestIdRef.current === myRequestId && !opts?.silent) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolvedRange?.start.getTime(), resolvedRange?.end.getTime(), session]
  );

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents, refreshTick]);

  // Live updating — silently re-polls in the background so new visits (and
  // their duration, once reported) show up without the admin having to hit
  // Refresh. Paused while this browser tab isn't the visible one, so an
  // admin panel left open in a background tab doesn't poll forever.
  useEffect(() => {
    if (subTab !== "overview" || tableMissing) return;
    const POLL_MS = 15000;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") fetchEvents({ silent: true });
    }, POLL_MS);
    return () => clearInterval(interval);
  }, [fetchEvents, subTab, tableMissing]);

  const stats = useMemo(() => {
    const human = events.filter((e) => !e.is_bot);
    const bots = events.filter((e) => e.is_bot);
    const prevHuman = previousEvents.filter((e) => !e.is_bot);

    const uniqueVisitors = new Set(human.map((e) => e.visitor_id)).size;
    const prevUniqueVisitors = new Set(prevHuman.map((e) => e.visitor_id)).size;

    const pctChange = (curr: number, prev: number): number | null => {
      if (prev === 0) return curr > 0 ? 100 : null;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const sourceCounts = new Map<string, number>();
    human
      .filter((e) => e.source_category !== "internal")
      .forEach((e) => {
        const key = e.source || "Direct";
        sourceCounts.set(key, (sourceCounts.get(key) || 0) + 1);
      });
    const sources = Array.from(sourceCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const deviceCounts = new Map<string, number>();
    human.forEach((e) => {
      const key = e.device || "Desktop";
      deviceCounts.set(key, (deviceCounts.get(key) || 0) + 1);
    });
    const devices = ["Desktop", "Mobile", "Tablet"].map((name) => ({
      name,
      count: deviceCounts.get(name) || 0,
    }));

    const pageCounts = new Map<string, number>();
    human.forEach((e) => {
      const key = e.path || "/";
      pageCounts.set(key, (pageCounts.get(key) || 0) + 1);
    });
    const topPages = Array.from(pageCounts.entries())
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const dayCounts = new Map<string, number>();
    if (resolvedRange) {
      for (let t = resolvedRange.start.getTime(); t < resolvedRange.end.getTime(); t += 86400000) {
        dayCounts.set(toInputDate(new Date(t)), 0);
      }
    }
    events.forEach((e) => {
      const key = toInputDate(new Date(e.created_at));
      if (dayCounts.has(key)) dayCounts.set(key, (dayCounts.get(key) || 0) + 1);
    });
    const byDay = Array.from(dayCounts.entries()).map(([date, count]) => ({ date, count }));

    return {
      totalPageviews: events.length,
      totalPageviewsChange: pctChange(events.length, previousEvents.length),
      uniqueVisitors,
      uniqueVisitorsChange: pctChange(uniqueVisitors, prevUniqueVisitors),
      humanCount: human.length,
      botCount: bots.length,
      botPercent: events.length > 0 ? Math.round((bots.length / events.length) * 100) : 0,
      humanPercent: events.length > 0 ? Math.round((human.length / events.length) * 100) : 0,
      sources,
      devices,
      topPages,
      byDay,
    };
  }, [events, previousEvents, resolvedRange]);

  const maxSourceCount = Math.max(1, ...stats.sources.map((s) => s.count));
  const maxDeviceCount = Math.max(1, ...stats.devices.map((d) => d.count));
  const maxDayCount = Math.max(1, ...stats.byDay.map((d) => d.count));
  const maxPageCount = Math.max(1, ...stats.topPages.map((p) => p.count));

  // PostgREST simply omits a key from the row JSON when the underlying
  // column doesn't exist — so if we have at least one row and it lacks
  // "country", the analytics_events table predates this feature and needs
  // the ALTER TABLE migration run before any geo data will show up.
  const hasGeoColumns = events.length === 0 || "country" in events[0];
  const hasDurationColumn = events.length === 0 || "duration_seconds" in events[0];

  const blogStats = useMemo(() => {
    // Unlike the rest of this dashboard, bot visits are intentionally kept
    // here (not filtered out by default) — the per-visit detail table below
    // labels each row Bot or Human, and the filter toggle lets the admin
    // narrow down to just one kind.
    const blogVisits = events
      .filter((e) => e.path && e.path.startsWith("/blog/"))
      .filter((e) => {
        if (blogVisitorFilter === "human") return !e.is_bot;
        if (blogVisitorFilter === "bot") return !!e.is_bot;
        return true;
      });
    const byPath = new Map<string, AnalyticsEvent[]>();
    blogVisits.forEach((e) => {
      const key = e.path as string;
      if (!byPath.has(key)) byPath.set(key, []);
      byPath.get(key)!.push(e);
    });
    return Array.from(byPath.entries())
      .map(([path, evs]) => ({
        path,
        pageviews: evs.length,
        uniqueVisitors: new Set(evs.map((e) => e.visitor_id)).size,
        visits: [...evs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
      }))
      .sort((a, b) => b.pageviews - a.pageviews);
  }, [events, blogVisitorFilter]);

  const countryStats = useMemo(() => {
    const human = events.filter((e) => !e.is_bot);
    const counts = new Map<string, number>();
    human.forEach((e) => {
      const key = e.country || "Unknown";
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [events]);

  const maxCountryCount = Math.max(1, ...countryStats.map((c) => c.count));
  const maxBlogPageviews = Math.max(1, ...blogStats.map((b) => b.pageviews));

  // Blog post titles aren't in analytics_events (only the /blog/:id path
  // is) — look them up from `posts` once per unique id seen, so Blog Post
  // Performance can show a readable title instead of a bare UUID.
  const [blogTitles, setBlogTitles] = useState<Record<string, string>>({});

  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  useEffect(() => {
    const ids = Array.from(
      new Set(blogStats.map((b) => b.path.replace(/^\/blog\//, "")).filter(Boolean))
    );
    // `posts.id` is a uuid column — a single non-uuid value (e.g. a bot
    // hitting a fake/old dummy path like "/blog/d1") makes Postgres reject
    // the whole `.in(...)` batch with a type error, silently breaking title
    // lookups for every *valid* id in the same request too. Drop anything
    // that isn't actually a uuid before it ever reaches the query.
    const missing = ids.filter((id) => UUID_PATTERN.test(id) && !(id in blogTitles));
    if (missing.length === 0) return;

    let cancelled = false;
    supabase
      .from("posts")
      .select("id,title")
      .in("id", missing)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setBlogTitles((prev) => {
          const next = { ...prev };
          data.forEach((row: any) => {
            next[row.id] = row.title;
          });
          return next;
        });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blogStats]);

  const copyGeoSql = () => {
    navigator.clipboard.writeText(GEO_COLUMNS_SQL).then(() => {
      setCopiedGeoSql(true);
      setTimeout(() => setCopiedGeoSql(false), 2000);
    });
  };

  const copyDurationSql = () => {
    navigator.clipboard.writeText(DURATION_COLUMN_SQL).then(() => {
      setCopiedDurationSql(true);
      setTimeout(() => setCopiedDurationSql(false), 2000);
    });
  };

  const copySql = () => {
    navigator.clipboard.writeText(ANALYTICS_TABLE_SQL).then(() => {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    });
  };

  const DeltaBadge: React.FC<{ value: number | null }> = ({ value }) => {
    if (value === null) return null;
    const isUp = value >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded-full ${
          isUp ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
        }`}
      >
        {isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {Math.abs(value)}%
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-spirit-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-accent-600" />
            Traffic Analytics
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Real visitors, bots, and traffic sources — tracked first-party, no cookie banner required.
          </p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200 shrink-0">
          <span className="relative flex w-2 h-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full w-2 h-2 bg-green-500" />
          </span>
          Live tracking active
        </span>
      </div>

      <div className="flex gap-6 border-b border-gray-200">
        {(["overview", "integrations"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setSubTab(tab)}
            className={`pb-3 text-sm font-bold transition-colors border-b-2 -mb-px ${
              subTab === tab
                ? "border-spirit-800 text-spirit-900"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {tab === "overview" ? "Overview" : "Integrations & Tools"}
          </button>
        ))}
      </div>

      {subTab === "overview" && (
        <div className="space-y-6">
          {tableMissing ? (
            <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center">
              <Database className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-spirit-900 mb-2">Set Up Traffic Tracking</h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto mb-5">
                The <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">analytics_events</code> table
                doesn't exist yet. Run this once in your Supabase SQL editor, then refresh this page — every
                visit from then on will be tracked automatically.
              </p>
              <div className="relative max-w-xl mx-auto text-left">
                <pre className="bg-spirit-950 text-spirit-100 text-[11px] leading-relaxed rounded-xl p-4 overflow-x-auto max-h-56">
                  {ANALYTICS_TABLE_SQL}
                </pre>
                <button
                  onClick={copySql}
                  className="absolute top-3 right-3 flex items-center gap-1 text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded-lg transition"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSql ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative" ref={rangeMenuRef}>
                    <button
                      onClick={() => setRangeMenuOpen((o) => !o)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white shadow-sm text-xs font-bold text-spirit-900 hover:border-spirit-300 transition-colors"
                    >
                      <CalendarRange className="w-3.5 h-3.5 text-accent-600" />
                      {currentLabel}
                      <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${rangeMenuOpen ? "rotate-180" : ""}`} />
                    </button>

                    {/* Only the range-type list lives here — once Custom Selection is
                        active, its date pickers sit inline next to this button instead
                        of being nested inside this menu alongside the other options. */}
                    {rangeMenuOpen && (
                      <div className="absolute z-20 top-full left-0 mt-2 w-56 bg-white rounded-xl border border-gray-200 shadow-lg p-2">
                        {RANGE_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            onClick={() => selectRange(opt.key)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                              rangeKey === opt.key ? "bg-spirit-50 text-spirit-900" : "text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {rangeKey === "custom" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-400">From</span>
                      <input
                        type="date"
                        value={draftFrom}
                        max={draftTo || toInputDate(new Date())}
                        onChange={(e) => setDraftFrom(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-gray-200 shadow-sm text-xs font-bold text-spirit-900 outline-none focus:ring-2 focus:ring-spirit-500"
                      />
                      <span className="text-xs font-bold text-gray-400">To</span>
                      <input
                        type="date"
                        value={draftTo}
                        min={draftFrom || undefined}
                        max={toInputDate(new Date())}
                        onChange={(e) => setDraftTo(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-gray-200 shadow-sm text-xs font-bold text-spirit-900 outline-none focus:ring-2 focus:ring-spirit-500"
                      />
                      <button
                        onClick={applyCustomRange}
                        disabled={!draftFrom || !draftTo}
                        className="px-4 py-2 rounded-xl bg-spirit-800 hover:bg-spirit-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs transition"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-gray-400" title="This dashboard polls for new data every 15 seconds">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                      <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-green-500" />
                    </span>
                    Live
                  </span>
                  <button
                    onClick={() => setRefreshTick((t) => t + 1)}
                    className="flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-spirit-700 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
                  </button>
                </div>
              </div>

              {rangeKey === "custom" && !resolvedRange && (
                <p className="text-xs text-gray-400 italic -mt-2">Pick a start and end date, then click Apply to see traffic for that range.</p>
              )}

              {!hasGeoColumns && (
                <div className="bg-white border border-amber-200 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <Database className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-spirit-900 mb-1">Add Country / IP Tracking</h4>
                      <p className="text-xs text-gray-500 mb-3">
                        Your <code className="bg-gray-100 px-1.5 py-0.5 rounded">analytics_events</code> table was
                        set up before country and IP address tracking existed. Run this once in the Supabase SQL
                        editor to add it — existing data and tracking keep working either way.
                      </p>
                      <div className="relative max-w-xl text-left">
                        <pre className="bg-spirit-950 text-spirit-100 text-[11px] leading-relaxed rounded-xl p-4 overflow-x-auto">
                          {GEO_COLUMNS_SQL}
                        </pre>
                        <button
                          onClick={copyGeoSql}
                          className="absolute top-3 right-3 flex items-center gap-1 text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded-lg transition"
                        >
                          {copiedGeoSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedGeoSql ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {hasGeoColumns && !hasDurationColumn && (
                <div className="bg-white border border-amber-200 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <Database className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-spirit-900 mb-1">Add Time-on-Page Tracking</h4>
                      <p className="text-xs text-gray-500 mb-3">
                        Your <code className="bg-gray-100 px-1.5 py-0.5 rounded">analytics_events</code> table was
                        set up before visit duration tracking existed. Run this once in the Supabase SQL editor to
                        add it — existing data and tracking keep working either way.
                      </p>
                      <div className="relative max-w-xl text-left">
                        <pre className="bg-spirit-950 text-spirit-100 text-[11px] leading-relaxed rounded-xl p-4 overflow-x-auto">
                          {DURATION_COLUMN_SQL}
                        </pre>
                        <button
                          onClick={copyDurationSql}
                          className="absolute top-3 right-3 flex items-center gap-1 text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white px-2 py-1 rounded-lg transition"
                        >
                          {copiedDurationSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedDurationSql ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 h-28 animate-pulse" />
                  ))}
                </div>
              ) : (
                <>
                  {/* Stat tiles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                          <Eye className="w-4.5 h-4.5 text-[#2a78d6]" />
                        </span>
                        <DeltaBadge value={stats.totalPageviewsChange} />
                      </div>
                      <p className="text-2xl font-black text-spirit-900">{stats.totalPageviews.toLocaleString()}</p>
                      <p className="text-xs text-gray-500 font-semibold mt-0.5">Total Pageviews</p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center">
                          <Users className="w-4.5 h-4.5 text-[#eb6834]" />
                        </span>
                        <DeltaBadge value={stats.uniqueVisitorsChange} />
                      </div>
                      <p className="text-2xl font-black text-spirit-900">{stats.uniqueVisitors.toLocaleString()}</p>
                      <p className="text-xs text-gray-500 font-semibold mt-0.5">Unique Visitors</p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center">
                          <UserCheck className="w-4.5 h-4.5 text-[#0ca30c]" />
                        </span>
                        <span className="text-xs font-bold text-green-700">{stats.humanPercent}%</span>
                      </div>
                      <p className="text-2xl font-black text-spirit-900">{stats.humanCount.toLocaleString()}</p>
                      <p className="text-xs text-gray-500 font-semibold mt-0.5">Real Human Visits</p>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                          <Bot className="w-4.5 h-4.5 text-[#fab219]" />
                        </span>
                        <span className="text-xs font-bold text-amber-600">{stats.botPercent}%</span>
                      </div>
                      <p className="text-2xl font-black text-spirit-900">{stats.botCount.toLocaleString()}</p>
                      <p className="text-xs text-gray-500 font-semibold mt-0.5">Bot / Crawler Visits</p>
                    </div>
                  </div>

                  {/* Pageviews trend */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="text-sm font-bold text-spirit-900 mb-4">Pageviews Over Time</h3>
                    <div className="flex items-end gap-[3px] h-32 overflow-x-auto pb-1">
                      {stats.byDay.map((d) => (
                        <div
                          key={d.date}
                          className="group relative flex-1 min-w-[4px] flex flex-col items-center justify-end h-full"
                        >
                          <div className="hidden group-hover:flex absolute -top-8 left-1/2 -translate-x-1/2 bg-spirit-950 text-white text-[10px] font-bold px-2 py-1 rounded-md whitespace-nowrap z-10">
                            {d.date}: {d.count}
                          </div>
                          <div
                            className="w-full rounded-t-[4px] bg-[#2a78d6] group-hover:bg-[#1c5cab] transition-colors"
                            style={{ height: `${Math.max(2, (d.count / maxDayCount) * 100)}%` }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 font-semibold mt-2">
                      <span>{stats.byDay[0]?.date}</span>
                      <span>{stats.byDay[stats.byDay.length - 1]?.date}</span>
                    </div>
                  </div>

                  {/* Top Pages / Sources & Devices / Blog Post Performance —
                      three tabs in one card instead of three separate boxes. */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1.5">
                        <button
                          onClick={() => setPagesSubTab("sources")}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                            pagesSubTab === "sources"
                              ? "bg-spirit-900 text-white shadow-md"
                              : "text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          <Globe className="w-4 h-4" /> Sources &amp; Devices
                        </button>
                        <button
                          onClick={() => setPagesSubTab("top")}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                            pagesSubTab === "top"
                              ? "bg-spirit-900 text-white shadow-md"
                              : "text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          <FileText className="w-4 h-4" /> Top Pages
                        </button>
                        <button
                          onClick={() => setPagesSubTab("blog")}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                            pagesSubTab === "blog"
                              ? "bg-spirit-900 text-white shadow-md"
                              : "text-gray-500 hover:text-gray-700"
                          }`}
                        >
                          <TrendingUp className="w-4 h-4" /> Blog Post Performance
                        </button>
                      </div>

                      {pagesSubTab === "blog" && (
                        <div className="flex items-center gap-2 bg-gray-100 rounded-2xl p-2 shadow-inner shrink-0">
                          {(
                            [
                              { key: "all", label: "All", icon: Users, activeClass: "bg-spirit-900 text-white shadow-md" },
                              { key: "human", label: "Human", icon: UserCheck, activeClass: "bg-green-600 text-white shadow-md" },
                              { key: "bot", label: "Bot", icon: Bot, activeClass: "bg-amber-500 text-white shadow-md" },
                            ] as const
                          ).map((opt) => {
                            const Icon = opt.icon;
                            const isActive = blogVisitorFilter === opt.key;
                            return (
                              <button
                                key={opt.key}
                                onClick={() => setBlogVisitorFilter(opt.key)}
                                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                                  isActive
                                    ? opt.activeClass
                                    : "text-gray-500 hover:text-gray-800 hover:bg-white/70"
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {pagesSubTab === "blog" && (
                      <p className="text-xs text-gray-400 mb-4 -mt-2">
                        Click a post to see each visit's country, IP address, time spent on the page, and whether it
                        was a bot or a real visitor.
                      </p>
                    )}

                    {pagesSubTab === "top" ? (
                      stats.topPages.length === 0 ? (
                        <p className="text-sm text-gray-400 italic py-6 text-center">No page views recorded yet in this range.</p>
                      ) : (
                        <div className="space-y-2">
                          {stats.topPages.map((p, i) => {
                            const isBlogPost = p.path.startsWith("/blog/") && p.path !== "/blog/";
                            const blogId = isBlogPost ? p.path.replace(/^\/blog\//, "") : null;
                            const title = blogId ? blogTitles[blogId] : null;
                            const displayPath = title ? `/blog/${slugifyTitle(title)}` : p.path;
                            return (
                            <div key={p.path} className="flex items-center gap-3 text-sm">
                              <span className="text-xs font-bold text-gray-300 w-5 shrink-0">{i + 1}</span>
                              <span className="flex-1 min-w-0 truncate text-gray-700 font-medium">{displayPath}</span>
                              <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden hidden sm:block">
                                <div
                                  className="h-full rounded-full bg-[#2a78d6]"
                                  style={{ width: `${Math.round((p.count / maxPageCount) * 100)}%` }}
                                />
                              </div>
                              <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">{p.count}</span>
                            </div>
                            );
                          })}
                        </div>
                      )
                    ) : pagesSubTab === "sources" ? (
                      <div className="space-y-6">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Traffic Sources */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                          <h3 className="text-sm font-bold text-spirit-900 mb-1">Traffic Sources</h3>
                          <p className="text-xs text-gray-400 mb-4">Bot traffic excluded</p>
                          {stats.sources.length === 0 ? (
                            <p className="text-sm text-gray-400 italic py-6 text-center">No traffic recorded yet in this range.</p>
                          ) : (
                            <div className="space-y-3">
                              {stats.sources.map((s) => {
                                const Icon = iconForSource(s.name);
                                const color = colorForSource(s.name);
                                const pct = Math.round((s.count / maxSourceCount) * 100);
                                return (
                                  <div key={s.name} className="flex items-center gap-3">
                                    <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                                    <span className="text-xs font-bold text-gray-700 w-24 truncate shrink-0">{s.name}</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full rounded-full"
                                        style={{ width: `${pct}%`, backgroundColor: color }}
                                      />
                                    </div>
                                    <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">
                                      {s.count}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Device breakdown + Human vs Bot */}
                        <div className="space-y-6">
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                            <h3 className="text-sm font-bold text-spirit-900 mb-4">Devices</h3>
                            <div className="space-y-3">
                              {stats.devices.map((d, i) => {
                                const Icon = DEVICE_ICONS[d.name] || Monitor;
                                const color = CATEGORICAL[i];
                                const pct = Math.round((d.count / maxDeviceCount) * 100);
                                return (
                                  <div key={d.name} className="flex items-center gap-3">
                                    <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                                    <span className="text-xs font-bold text-gray-700 w-16 shrink-0">{d.name}</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full rounded-full"
                                        style={{ width: `${pct}%`, backgroundColor: color }}
                                      />
                                    </div>
                                    <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">
                                      {d.count}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                            <h3 className="text-sm font-bold text-spirit-900 mb-4">Real People vs. Bots</h3>
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <UserCheck className="w-4 h-4 shrink-0 text-[#0ca30c]" />
                                <span className="text-xs font-bold text-gray-700 w-16 shrink-0">Human</span>
                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full bg-[#0ca30c]" style={{ width: `${stats.humanPercent}%` }} />
                                </div>
                                <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">
                                  {stats.humanCount}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <Bot className="w-4 h-4 shrink-0 text-[#fab219]" />
                                <span className="text-xs font-bold text-gray-700 w-16 shrink-0">Bot</span>
                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full bg-[#fab219]" style={{ width: `${stats.botPercent}%` }} />
                                </div>
                                <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">
                                  {stats.botCount}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Visitors by country */}
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <h3 className="text-sm font-bold text-spirit-900 mb-1 flex items-center gap-2">
                          <Globe className="w-4 h-4 text-gray-400" /> Visitors by Country
                        </h3>
                        <p className="text-xs text-gray-400 mb-4">Bot traffic excluded</p>
                        {!hasGeoColumns ? (
                          <p className="text-sm text-gray-400 italic py-6 text-center">
                            Run the migration above to start recording visitor country.
                          </p>
                        ) : countryStats.length === 0 ? (
                          <p className="text-sm text-gray-400 italic py-6 text-center">No traffic recorded yet in this range.</p>
                        ) : (
                          <div className="space-y-3">
                            {countryStats.map((c) => (
                              <div key={c.name} className="flex items-center gap-3">
                                <span className="text-xs font-bold text-gray-700 w-28 truncate shrink-0">{c.name}</span>
                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#1baf7a]"
                                    style={{ width: `${Math.round((c.count / maxCountryCount) * 100)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-black text-spirit-900 w-10 text-right shrink-0">
                                  {c.count}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      </div>
                    ) : blogStats.length === 0 ? (
                      <p className="text-sm text-gray-400 italic py-6 text-center">
                        {blogVisitorFilter === "all"
                          ? "No blog post visits recorded yet in this range."
                          : `No ${blogVisitorFilter} visits recorded yet in this range.`}
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {blogStats.map((b) => {
                          const isOpen = expandedBlogPath === b.path;
                          const postId = b.path.replace(/^\/blog\//, "");
                          const resolvedTitle = blogTitles[postId];
                          const displayPath = resolvedTitle ? `/blog/${slugifyTitle(resolvedTitle)}` : b.path;
                          return (
                            <div key={b.path} className="py-2.5">
                              <div
                                onClick={() => setExpandedBlogPath(isOpen ? null : b.path)}
                                className="w-full flex items-center gap-3 text-sm text-left cursor-pointer group/row"
                              >
                                <button
                                  type="button"
                                  title={isOpen ? "Collapse" : "Expand"}
                                  className={`flex items-center justify-center rounded-full border-2 border-white shadow-lg shrink-0 transition-all duration-300 ${
                                    isOpen
                                      ? "w-7 h-7 bg-accent-500 group-hover/row:bg-accent-600 text-white"
                                      : "w-7 h-7 bg-spirit-700 group-hover/row:bg-accent-600 text-white"
                                  }`}
                                >
                                  <ChevronDown
                                    size={15}
                                    className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                                  />
                                </button>
                                <a
                                  href={b.path}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex-1 min-w-0 group"
                                  title="Open this post"
                                >
                                  <span className="flex items-center gap-1.5 truncate text-sm text-spirit-600 font-bold group-hover:text-spirit-800 group-hover:underline">
                                    {displayPath}
                                    <ExternalLink className="w-3 h-3 text-spirit-300 group-hover:text-spirit-600 shrink-0" />
                                  </span>
                                </a>
                                <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full rounded-full bg-[#4a3aa7]"
                                    style={{ width: `${Math.round((b.pageviews / maxBlogPageviews) * 100)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-black text-spirit-900 w-16 text-right shrink-0">
                                  {b.pageviews} {b.pageviews === 1 ? "view" : "views"}
                                </span>
                                <span className="text-xs font-bold text-gray-400 w-24 text-right shrink-0 hidden md:block">
                                  {b.uniqueVisitors} unique
                                </span>
                              </div>

                              {isOpen && (
                                <div className="mt-2 ml-6 overflow-x-auto">
                                  <table className="w-full text-xs">
                                    <thead>
                                      <tr className="text-gray-400 font-bold text-left">
                                        <th className="pb-1.5 pr-4">Time</th>
                                        <th className="pb-1.5 pr-4">Country</th>
                                        <th className="pb-1.5 pr-4">IP Address</th>
                                        <th className="pb-1.5 pr-4">Visitor</th>
                                        <th className="pb-1.5 pr-4">Device</th>
                                        <th className="pb-1.5">Duration</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {b.visits.slice(0, 50).map((v) => (
                                        <tr key={v.id} className="border-t border-gray-50">
                                          <td className="py-1.5 pr-4 text-gray-500 whitespace-nowrap">
                                            {new Date(v.created_at).toLocaleString()}
                                          </td>
                                          <td className="py-1.5 pr-4 text-gray-700 font-semibold whitespace-nowrap">
                                            {v.country || "Unknown"}
                                          </td>
                                          <td className="py-1.5 pr-4 text-gray-700 font-mono whitespace-nowrap">
                                            {v.ip_address || "—"}
                                          </td>
                                          <td className="py-1.5 pr-4 whitespace-nowrap">
                                            {v.is_bot ? (
                                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                                <Bot className="w-3 h-3" /> Bot
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                                                <UserCheck className="w-3 h-3" /> Human
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-1.5 pr-4 text-gray-500 whitespace-nowrap">{v.device}</td>
                                          <td className="py-1.5 text-gray-700 font-semibold whitespace-nowrap">
                                            {formatDuration(v.duration_seconds)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                  {b.visits.length > 50 && (
                                    <p className="text-[11px] text-gray-400 italic mt-1.5">
                                      Showing the most recent 50 of {b.visits.length} visits.
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </>
              )}
            </>
          )}
        </div>
      )}

      {subTab === "integrations" && (
        <IntegrationsPanel onNotification={onNotification} />
      )}
    </div>
  );
};

// Pasting the whole snippet Google hands you (or the wrong tool's ID
// entirely) into a bare-ID field is the single most common reason a tag
// never shows up as verified — the resulting src/config call is garbage.
// Catch it inline, before Save, instead of silently storing it.
function gaOrGtmFieldWarning(key: keyof TrackingIntegrations, raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (key === "gaMeasurementId") {
    if (extractGa4MeasurementId(trimmed)) return null;
    const gtm = extractGtmContainerId(trimmed);
    if (gtm) {
      return `That's a Google Tag Manager ID (${gtm}), not a GA4 Measurement ID. Paste it in the Google Tag Manager field below instead — then get your Measurement ID (starts with "G-") from GA4 > Admin > Data Streams.`;
    }
    return `This doesn't look like a GA4 Measurement ID — it should start with "G-" (e.g. G-ABC1234XYZ), not a full script tag.`;
  }

  if (key === "gtmContainerId") {
    if (extractGtmContainerId(trimmed)) return null;
    const ga = extractGa4MeasurementId(trimmed);
    if (ga) {
      return `That's a GA4 Measurement ID (${ga}), not a Tag Manager container. Paste it in the Google Analytics 4 field above instead — then get your container ID (starts with "GTM-") from Tag Manager > Admin > Container Settings.`;
    }
    return `This doesn't look like a Tag Manager container ID — it should start with "GTM-" (e.g. GTM-ABC1234), not a full script tag.`;
  }

  return null;
}

const IntegrationsPanel: React.FC<{ onNotification?: (message: string) => void }> = ({ onNotification }) => {
  const [values, setValues] = useState<TrackingIntegrations>(() => getStoreSettings().integrations || {});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const handleSave = (key: keyof TrackingIntegrations) => {
    const raw = (values[key] || "").toString().trim();

    if (key === "gaMeasurementId" || key === "gtmContainerId") {
      const warning = gaOrGtmFieldWarning(key, raw);
      if (warning) {
        onNotification?.(`Not saved — ${warning}`);
        return;
      }
    }

    // Auto-clean a full pasted snippet/tag down to just the real value before storing it.
    const sanitized =
      key === "gaMeasurementId" ? extractGa4MeasurementId(raw) || raw :
      key === "gtmContainerId" ? extractGtmContainerId(raw) || raw :
      key === "searchConsoleVerification" ? extractMetaContent(raw) :
      key === "bingVerificationCode" ? extractMetaContent(raw) :
      raw;

    if (sanitized !== (values[key] || "")) {
      setValues((v) => ({ ...v, [key]: sanitized }));
    }

    setSavingKey(key);
    const settings = getStoreSettings();
    const nextIntegrations = { ...(settings.integrations || {}), ...values, [key]: sanitized };
    saveStoreSettings({ ...settings, integrations: nextIntegrations });
    setTimeout(() => {
      setSavingKey(null);
      onNotification?.("Integration saved — the tracking tag is now live on your site.");
    }, 400);
  };

  return (
    <div className="space-y-4">
      <div className="bg-spirit-50 border border-spirit-100 rounded-2xl p-5 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-spirit-600 shrink-0 mt-0.5" />
        <p className="text-sm text-spirit-800">
          These connect <strong>real external tools</strong> — the moment you save a valid ID, the matching
          tracking snippet goes live on your public site. Each tool keeps its own dashboard; this panel only
          controls whether that tool's tag is switched on.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {INTEGRATIONS.map((cfg) => {
          const Icon = cfg.icon;
          const value = values[cfg.key] || "";
          const isConnected = value.trim().length > 0;
          const fieldWarning = gaOrGtmFieldWarning(cfg.key, value);
          return (
            <div key={cfg.key} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <span className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-spirit-700" />
                </span>
                <span
                  className={`flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-full ${
                    isConnected ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-400"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-green-500" : "bg-gray-300"}`} />
                  {isConnected ? "Connected" : "Not connected"}
                </span>
              </div>
              <h4 className="text-sm font-bold text-spirit-900">{cfg.name}</h4>
              <p className="text-xs text-gray-500 mt-1 mb-3 flex-1">{cfg.description}</p>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValues({ ...values, [cfg.key]: e.target.value })}
                  placeholder={cfg.placeholder}
                  className={`w-full px-3 py-2 rounded-lg border outline-none text-xs font-mono focus:ring-2 ${
                    fieldWarning
                      ? "border-amber-400 focus:ring-amber-400"
                      : "border-gray-300 focus:ring-spirit-500"
                  }`}
                />
                <button
                  onClick={() => handleSave(cfg.key)}
                  disabled={savingKey === cfg.key}
                  className="shrink-0 px-3 rounded-lg bg-spirit-800 hover:bg-spirit-700 text-white font-bold text-xs transition disabled:opacity-60"
                >
                  {savingKey === cfg.key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </button>
              </div>
              {fieldWarning && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>{fieldWarning}</span>
                </p>
              )}
              <p className="text-[11px] text-gray-400 mb-2">{cfg.helpText}</p>
              <a
                href={cfg.learnMoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-spirit-600 hover:text-spirit-800 transition"
              >
                Open {cfg.name} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TrafficAnalyticsTab;
