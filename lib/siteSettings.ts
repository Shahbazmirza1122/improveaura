// Generic key/value store for admin-configurable, publicly-readable
// site-wide toggles. First (and so far only) use: showing/hiding the live
// chat floating icon (components/ChatBox.tsx), from Admin > Appearance
// (components/admin/AppearanceSettings.tsx). Designed to take more toggles
// later (e.g. the WhatsApp button) without a new table each time.
import { supabase } from './supabase';

export const SITE_SETTINGS_TABLE_SQL = `-- SITE SETTINGS TABLE SETUP (admin-configurable, publicly-readable feature toggles)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
-- Public can read (so every visitor's browser can check a toggle like
-- "is the chat widget on"); only the server's SECRET key (server.ts, via
-- /api/admin/db/site_settings) can write — it bypasses RLS. Never add an
-- insert/update/delete policy here for anon/authenticated.
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings" on public.site_settings
  for select
  using (true);

insert into public.site_settings (key, value)
values ('chat_widget_visible', 'true'::jsonb)
on conflict (key) do nothing;
`;

export const CHAT_WIDGET_VISIBLE_KEY = 'chat_widget_visible';

// Supabase/PostgREST doesn't actually return the raw Postgres "undefined_table"
// code (42P01) for a table missing from its schema cache — it wraps it as its
// own PGRST205 with a "Could not find the table ... in the schema cache"
// message instead (confirmed directly against this project's REST API).
// Mirrors lib/navMenuData.ts's isMissingTableError exactly, since both ran
// into the same mismatch.
export const isMissingTableError = (error: any) =>
  !!error &&
  (error.code === '42P01' ||
    error.message?.includes('Could not find the table') ||
    error.message?.includes('does not exist'));

// Table not migrated yet or any other read failure: fail open so the
// feature this gates (the chat widget) behaves exactly as it did before
// this toggle existed, rather than silently disappearing.
export async function fetchSiteSetting<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const { data, error } = await supabase.from('site_settings').select('value').eq('key', key).maybeSingle();
    if (error || !data) return defaultValue;
    return (data.value as T) ?? defaultValue;
  } catch {
    return defaultValue;
  }
}
