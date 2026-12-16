// Every reserved `posts.category` value used for non-article records —
// settings, leads, requests, logs, section/page config, etc. This table
// doubles as a generic key-value store for a lot of the admin's features
// (see services/*.ts), each tagging its own rows with a `_..._` category so
// they're easy to filter in or out.
//
// Kept in one place so every "give me the real blog posts" query uses the
// exact same exclusion list, instead of each file hand-rolling its own
// (partial) `.neq()` chain that drifts out of sync with the others — that
// drift is exactly how `_prayer_request_` rows ended up leaking into
// Admin > Manage Blog's post list as if they were articles.
export const RESERVED_POST_CATEGORIES = [
  '_page_section_',
  '_form_lead_',
  '_banner_',
  '_blog_section_',
  '_blog_category_',
  '_spiritual_request_',
  '_prayer_request_',
  '_pray_community_',
  '_donation_record_',
  '_donation_settings_',
  '_social_links_',
  // Legacy — email logs moved to their own `email_logs` table (see
  // services/emailLogService.ts); kept here only so any row inserted under
  // this category before that move doesn't show up as an "article".
  '_email_log_',
] as const;

// Applies every RESERVED_POST_CATEGORIES exclusion to a Supabase query
// builder in one call, e.g.:
//   applyRealPostsFilter(supabase.from('posts').select('*'))
// Untyped on purpose: chaining `.neq()` through a generic against
// supabase-js's own (deeply recursive) query builder type blows up
// TypeScript's instantiation depth limit (TS2589). All this needs is
// "has a chainable .neq(column, value)", which every supabase-js query
// builder satisfies regardless.
export function applyRealPostsFilter(query: any) {
  return RESERVED_POST_CATEGORIES.reduce((q, category) => q.neq('category', category), query);
}
