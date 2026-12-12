-- 1. PRODUCTS TABLE SETUP
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  price text not null,
  image text not null,
  category text not null,
  description text,
  sku text,
  sale_price text,
  sale_start text,
  sale_end text,
  is_out_of_stock boolean default false,
  is_blur_before_buy boolean default false,
  is_wrap_before_buy boolean default false
);

-- Add columns if table exists but columns do not
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists sale_price text;
alter table public.products add column if not exists sale_start text;
alter table public.products add column if not exists sale_end text;
alter table public.products add column if not exists sale_tag text;
alter table public.products add column if not exists gallery jsonb default '[]'::jsonb;
alter table public.products add column if not exists is_out_of_stock boolean default false;
alter table public.products add column if not exists is_blur_before_buy boolean default false;
alter table public.products add column if not exists is_wrap_before_buy boolean default false;
alter table public.products add column if not exists slug text;
alter table public.products add column if not exists content text;
alter table public.products add column if not exists meta_title text;
alter table public.products add column if not exists meta_description text;
alter table public.products add column if not exists seo_keywords text;
alter table public.products add column if not exists search_tags text;
alter table public.products add column if not exists currency text default 'USD';
alter table public.products add column if not exists colors jsonb default '[]'::jsonb;
alter table public.products add column if not exists sizes jsonb default '[]'::jsonb;
alter table public.products add column if not exists product_type text;
alter table public.products add column if not exists materials jsonb default '[]'::jsonb;
alter table public.products add column if not exists variants jsonb default '[]'::jsonb;
alter table public.products add column if not exists brand text;
alter table public.products add column if not exists is_choice boolean default false;
alter table public.products add column if not exists is_super_deal boolean default false;
alter table public.products add column if not exists coupon_text text;
alter table public.products add column if not exists rating numeric;
alter table public.products add column if not exists review_count int default 0;
alter table public.products add column if not exists sold_count int default 0;
alter table public.products add column if not exists stock_count int;
alter table public.products add column if not exists tag_colors jsonb default '{}'::jsonb;
alter table public.products add column if not exists display_area text default 'catalog';
alter table public.products add column if not exists assigned_sections jsonb default '[]'::jsonb;
alter table public.products add column if not exists is_virtual boolean default false;
alter table public.products add column if not exists download_file_path text;
alter table public.products add column if not exists coins_reward int default 0;
alter table public.products add column if not exists coins_promo_bonus int;
alter table public.products add column if not exists coins_promo_end timestamp with time zone;

-- Enable RLS for Products (Drop first to avoid duplication errors)
alter table public.products enable row level security;
drop policy if exists "Enable all access for all users" on public.products;
create policy "Enable all access for all users" on public.products for all using (true) with check (true);

-- 2. ORDERS TABLE SETUP
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid,
  items jsonb,
  total numeric,
  status text
);
alter table public.orders add column if not exists coins_redeemed int default 0;
alter table public.orders add column if not exists coins_earned int default 0;
-- Enable RLS for Orders (Drop first to avoid duplication errors)
alter table public.orders enable row level security;
drop policy if exists "Enable all access for all users" on public.orders;
create policy "Enable all access for all users" on public.orders for all using (true) with check (true);

-- 3. BLOG POSTS TABLE SETUP
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  excerpt text,
  content text,
  author text,
  image_url text,
  category text,
  status text default 'draft',
  date text,
  is_latest boolean default false,
  related_ids text[]
);
-- Enable RLS for Posts (Drop first to avoid duplication errors)
alter table public.posts enable row level security;
drop policy if exists "Enable all access for all users" on public.posts;
create policy "Enable all access for all users" on public.posts for all using (true) with check (true);
-- 3b. TRAFFIC ANALYTICS TABLE SETUP (first-party pageview tracking)
create table if not exists public.analytics_events (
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

-- 4. COUPONS TABLE SETUP
create table if not exists public.coupons (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  code text not null,
  discount_percent numeric not null,
  product_id uuid references public.products(id) on delete cascade
);
-- Enable RLS for Coupons
alter table public.coupons enable row level security;
drop policy if exists "Enable all access for all users" on public.coupons;
create policy "Enable all access for all users" on public.coupons for all using (true) with check (true);

-- RELOAD SCHEMA CACHE (Critical for Foreign Keys)
NOTIFY pgrst, 'reload schema';

-- 5. SERVICE CATEGORIES TABLE SETUP
create table if not exists public.service_categories (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  description text,
  image_url text,
  related_products jsonb default '[]'::jsonb,
  related_articles jsonb default '[]'::jsonb
);

-- Add columns if table exists but columns do not
alter table public.service_categories add column if not exists related_products jsonb default '[]'::jsonb;
alter table public.service_categories add column if not exists related_articles jsonb default '[]'::jsonb;

alter table public.service_categories enable row level security;
drop policy if exists "Enable all access for all users" on public.service_categories;
create policy "Enable all access for all users" on public.service_categories for all using (true) with check (true);

-- 5B. SPIRITUAL SERVICES TABLE SETUP (With full rich content, pricing, procedures)
create table if not exists public.services (
  id text primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  slug text,
  description text,
  content text,
  category text,
  category_id uuid references public.service_categories(id) on delete set null,
  icon text,
  image_url text,
  price text,
  duration text,
  features jsonb default '[]'::jsonb,
  status text default 'active'
);

alter table public.services enable row level security;
drop policy if exists "Enable all access for all users" on public.services;
create policy "Enable all access for all users" on public.services for all using (true) with check (true);

-- 6. TESTIMONIALS / HAPPY CLIENTS TABLE SETUP
create table if not exists public.testimonials (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  role text,
  location text,
  image_url text,
  service text,
  quote text not null,
  rating int default 5,
  status text default 'pending'
);
-- Enable RLS for Testimonials (Drop first to avoid duplication errors)
alter table public.testimonials enable row level security;
drop policy if exists "Enable all access for all users" on public.testimonials;
create policy "Enable all access for all users" on public.testimonials for all using (true) with check (true);

-- 7. FAQS TABLE SETUP
create table if not exists public.faqs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  question text not null,
  answer text not null,
  show_on_faq_page boolean default true,
  show_on_store_page boolean default false,
  product_scope text default 'none',
  product_ids jsonb default '[]'::jsonb,
  order_index int default 0,
  status text default 'active'
);
-- Enable RLS for FAQs (Drop first to avoid duplication errors)
alter table public.faqs enable row level security;
drop policy if exists "Enable all access for all users" on public.faqs;
create policy "Enable all access for all users" on public.faqs for all using (true) with check (true);

-- 8. PRODUCT REVIEWS TABLE SETUP
create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  product_id text not null,
  customer_name text not null,
  customer_email text,
  rating int not null default 5,
  comment text not null,
  status text default 'visible'
);
-- Enable RLS for Reviews (Drop first to avoid duplication errors)
alter table public.reviews enable row level security;
drop policy if exists "Enable all access for all users" on public.reviews;
create policy "Enable all access for all users" on public.reviews for all using (true) with check (true);

-- 9. USER WISHLISTS TABLE SETUP (customer dashboard)
create table if not exists public.wishlists (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  product_id text not null,
  unique (user_id, product_id)
);
-- Enable RLS for Wishlists (Drop first to avoid duplication errors)
alter table public.wishlists enable row level security;
drop policy if exists "Enable all access for all users" on public.wishlists;
create policy "Enable all access for all users" on public.wishlists for all using (true) with check (true);

-- 10. CUSTOMER DASHBOARD SPIRITUAL PROGRAMS (3-Day Dua Program, Friday Wazifa, Muraqba)
create table if not exists public.dua_program_enrollments (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null unique,
  enrolled_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.dua_program_enrollments enable row level security;
drop policy if exists "Enable all access for all users" on public.dua_program_enrollments;
create policy "Enable all access for all users" on public.dua_program_enrollments for all using (true) with check (true);

create table if not exists public.wazifa_submissions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  wazifa_count int not null
);
alter table public.wazifa_submissions enable row level security;
drop policy if exists "Enable all access for all users" on public.wazifa_submissions;
create policy "Enable all access for all users" on public.wazifa_submissions for all using (true) with check (true);

create table if not exists public.muraqba_sessions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  session_name text
);
alter table public.muraqba_sessions enable row level security;
drop policy if exists "Enable all access for all users" on public.muraqba_sessions;
create policy "Enable all access for all users" on public.muraqba_sessions for all using (true) with check (true);

-- 11. NOOR COINS (reward wallet): per-currency conversion rate + the earn/redeem ledger
create table if not exists public.coin_settings (
  currency text primary key,
  coin_value numeric not null default 1
);
alter table public.coin_settings enable row level security;
drop policy if exists "Enable all access for all users" on public.coin_settings;
create policy "Enable all access for all users" on public.coin_settings for all using (true) with check (true);

create table if not exists public.noor_coin_ledger (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid not null,
  order_id uuid,
  type text not null check (type in ('earn', 'redeem', 'adjust')),
  amount int not null,
  note text
);
alter table public.noor_coin_ledger enable row level security;
drop policy if exists "Enable all access for all users" on public.noor_coin_ledger;
create policy "Enable all access for all users" on public.noor_coin_ledger for all using (true) with check (true);

-- 12. STORAGE BUCKET for virtual/digital product downloads (private, served via signed URLs)
insert into storage.buckets (id, name, public)
values ('product-downloads', 'product-downloads', false)
on conflict (id) do nothing;

drop policy if exists "Enable all access for all users" on storage.objects;
create policy "Enable all access for all users" on storage.objects for all
  using (bucket_id = 'product-downloads')
  with check (bucket_id = 'product-downloads');

-- ADMIN USERS TABLE SETUP (admin login + per-tab permissions)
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
drop policy if exists "Enable all access for all users" on public.admin_users;
create policy "Enable all access for all users" on public.admin_users for all using (true) with check (true);

-- NAV MENU ITEMS (Spiritual Services categories, Aura Healing, Our Impact)
create table if not exists public.nav_menu_items (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  section text not null check (section in ('spiritual_services_categories', 'spiritual_services_grid', 'aura_healing', 'our_impact')),
  parent_id uuid references public.nav_menu_items(id) on delete cascade,
  title text not null,
  description text default '',
  message text default '',
  contribution_text text default '',
  badge_text text default '',
  badge_color text default '',
  href text default '',
  icon_name text default 'Sparkles',
  icon_image_url text default '',
  bg_color text default '#9e164a',
  icon_color text default '#ffffff',
  text_color text default '#9e164a',
  order_index int default 0,
  status text default 'active'
);
alter table public.nav_menu_items enable row level security;
drop policy if exists "Enable all access for all users" on public.nav_menu_items;
create policy "Enable all access for all users" on public.nav_menu_items for all using (true) with check (true);

-- Seed with the current (real) menu content so the admin starts from
-- today's live site instead of an empty list. Safe to re-run.
insert into public.nav_menu_items (id, section, parent_id, title, description, message, contribution_text, badge_text, badge_color, href, icon_name, icon_image_url, bg_color, icon_color, text_color, order_index, status) values
  ('3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'spiritual_services_categories', null, 'Healing Talismans', '', '', '', '', '', '/services?category=healing-talismans', 'HeartPulse', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('f607da42-1e23-4cba-a08a-755610ac0639', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'OCD', '', '', '', '', '', '/services?category=healing-talismans&service=ocd', 'HeartPulse', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('ac485059-db6a-4683-a9a0-20ad1f9328ad', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Depression', '', '', '', '', '', '/services?category=healing-talismans&service=depression', 'HeartPulse', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('9dc0debb-797a-4c74-909b-8ae39e3fd4d6', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Panic Attacks', '', '', '', '', '', '/services?category=healing-talismans&service=panic-attacks', 'HeartPulse', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('e46cc42c-5490-440e-a63f-4d64aaa3e08d', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Migraine', '', '', '', '', '', '/services?category=healing-talismans&service=migraine', 'HeartPulse', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('9bb7cb16-0c7b-4005-af2b-35e7ef75eb51', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Anxiety', '', '', '', '', '', '/services?category=healing-talismans&service=anxiety', 'HeartPulse', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('0e8c8b5a-a6e3-4846-8e4e-9887991b61b8', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'Psoriasis', '', '', '', '', '', '/services?category=healing-talismans&service=psoriasis', 'HeartPulse', '', '#f43f5e', '#ffffff', '#f43f5e', 5, 'active'),
  ('9108500f-50b3-490e-a1a8-1c01ccd6050d', 'spiritual_services_categories', '3e59fb45-208d-4a20-8afb-14bdf2b480f3', 'See All', '', '', '', '', '', '/services?category=healing-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 6, 'active'),
  ('9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'spiritual_services_categories', null, 'Love Talismans', '', '', '', '', '', '/services?category=love-talismans', 'HeartHandshake', '', '#f43f5e', '#ffffff', '#f43f5e', 1, 'active'),
  ('cc26fbb3-ee3f-4da9-a703-5022b7104f42', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Siblings Love', '', '', '', '', '', '/services?category=love-talismans&service=siblings-love', 'HeartHandshake', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('8420a568-4f3d-45be-9c49-e279f8a902b7', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Husband Wife Love', '', '', '', '', '', '/services?category=love-talismans&service=husband-wife-love', 'HeartHandshake', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('6a63fdd3-4354-47ea-bb69-a09a1c118cfd', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Love Marriage', '', '', '', '', '', '/services?category=love-talismans&service=love-marriage', 'HeartHandshake', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('f116a4c9-83e1-4586-b789-810524173ff3', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Ex Love Back', '', '', '', '', '', '/services?category=love-talismans&service=ex-love-back', 'HeartHandshake', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('366e55e6-5d68-4562-93aa-625f4af5c36a', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'To Make Child Obedient', '', '', '', '', '', '/services?category=love-talismans&service=to-make-child-obedient', 'HeartHandshake', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('68da6d98-6fe4-4fba-8519-c3ddd114f181', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'Friend’s Love', '', '', '', '', '', '/services?category=love-talismans&service=friend-s-love', 'HeartHandshake', '', '#f43f5e', '#ffffff', '#f43f5e', 5, 'active'),
  ('50b928e8-5e98-468d-b105-a78dd6c02919', 'spiritual_services_categories', '9c20edb5-9e02-40d4-bfd4-8ad72a5dc5f6', 'See All', '', '', '', '', '', '/services?category=love-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 6, 'active'),
  ('f850a01d-df3a-4cb7-9e45-589da85d4521', 'spiritual_services_categories', null, 'Success Talismans', '', '', '', '', '', '/services?category=success-talismans', 'TrendingUp', '', '#10b981', '#ffffff', '#10b981', 2, 'active'),
  ('a461b82c-ba51-4fb1-b236-31636892badc', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Business Success', '', '', '', '', '', '/services?category=success-talismans&service=business-success', 'TrendingUp', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('cca63e3e-821c-4711-9e78-9cf5b4feb938', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Exams Success', '', '', '', '', '', '/services?category=success-talismans&service=exams-success', 'TrendingUp', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('d41b0256-f0c9-4b2a-b1a5-fe441d024d86', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Travel Success', '', '', '', '', '', '/services?category=success-talismans&service=travel-success', 'TrendingUp', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('a51ae61a-2954-489a-80db-b53236079c0a', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'Court Case Success', '', '', '', '', '', '/services?category=success-talismans&service=court-case-success', 'TrendingUp', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('6e3482ee-97c0-4d2c-8d1c-a3abd0833b88', 'spiritual_services_categories', 'f850a01d-df3a-4cb7-9e45-589da85d4521', 'See All', '', '', '', '', '', '/services?category=success-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 4, 'active'),
  ('a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'spiritual_services_categories', null, 'Wealth Talismans', '', '', '', '', '', '/services?category=wealth-talismans', 'Landmark', '', '#f59e0b', '#ffffff', '#f59e0b', 3, 'active'),
  ('97981caf-420c-438d-bf51-4ececf8b2c8e', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Debt Relief', '', '', '', '', '', '/services?category=wealth-talismans&service=debt-relief', 'Landmark', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('606b1589-9d7d-4231-85d6-0a2a907aac14', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Stuck Money', '', '', '', '', '', '/services?category=wealth-talismans&service=stuck-money', 'Landmark', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('ece681af-2952-4893-87bf-f5eba5877707', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Investment', '', '', '', '', '', '/services?category=wealth-talismans&service=investment', 'Landmark', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('0062d53e-c67e-4848-9d10-23cbeba22a91', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Customer Attraction', '', '', '', '', '', '/services?category=wealth-talismans&service=customer-attraction', 'Landmark', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('f46fea6a-c049-48b6-8e81-0ebe800b2d00', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'Financial Blockages', '', '', '', '', '', '/services?category=wealth-talismans&service=financial-blockages', 'Landmark', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('75728181-b2ac-4009-b5b9-3b0d316c9fd8', 'spiritual_services_categories', 'a7872825-c8e9-4690-9dfe-6b4e52d6f725', 'See All', '', '', '', '', '', '/services?category=wealth-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('f031f235-af43-4c76-acc3-daf791a11497', 'spiritual_services_categories', null, 'Pregnancy Talismans', '', '', '', '', '', '/services?category=pregnancy-talismans', 'Baby', '', '#ec4899', '#ffffff', '#ec4899', 4, 'active'),
  ('ea880101-5f4f-4c72-8e5e-d5d5f1876213', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'For Baby Boy', '', '', '', '', '', '/services?category=pregnancy-talismans&service=for-baby-boy', 'Baby', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('784bb226-d78a-43cc-a535-3de0717759a8', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'For Baby Girl', '', '', '', '', '', '/services?category=pregnancy-talismans&service=for-baby-girl', 'Baby', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('9781a7c4-ac30-458d-a728-17213df25d3c', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Get Pregnant', '', '', '', '', '', '/services?category=pregnancy-talismans&service=get-pregnant', 'Baby', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('6cd21fde-54bf-4271-b00f-321cde8cfdb3', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Miscarriages', '', '', '', '', '', '/services?category=pregnancy-talismans&service=miscarriages', 'Baby', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('fc6e2beb-a7cb-4e19-bc9c-d6700177be13', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'Infertility', '', '', '', '', '', '/services?category=pregnancy-talismans&service=infertility', 'Baby', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('63bf5495-c7e9-4775-8296-6f67a1c65f90', 'spiritual_services_categories', 'f031f235-af43-4c76-acc3-daf791a11497', 'See All', '', '', '', '', '', '/services?category=pregnancy-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('f8ee8fdb-5b39-4447-a875-2428c7e35303', 'spiritual_services_categories', null, 'Protection Talismans', '', '', '', '', '', '/services?category=protection-talismans', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 5, 'active'),
  ('af39e3f2-be10-4963-a3a2-3aed2e4edd7c', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Evil Energies', '', '', '', '', '', '/services?category=protection-talismans&service=evil-energies', 'ShieldCheck', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('dac23a50-9663-4cf7-9745-a275bd08be51', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Evil Eye', '', '', '', '', '', '/services?category=protection-talismans&service=evil-eye', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('cd8d7592-e09b-4b74-ab51-019c3f6ba21a', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Obsessive Spirit Detachment', '', '', '', '', '', '/services?category=protection-talismans&service=obsessive-spirit-detachment', 'ShieldCheck', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('fa0409ad-ad76-468d-bbf5-3c36c8f7243a', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Sleep Paralysis', '', '', '', '', '', '/services?category=protection-talismans&service=sleep-paralysis', 'ShieldCheck', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('b8d8ef9c-32ed-49ca-ac53-fb837857c861', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'Black Magic', '', '', '', '', '', '/services?category=protection-talismans&service=black-magic', 'ShieldCheck', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('ab52baab-6ce7-4e6c-9c5a-9b1cc98419bb', 'spiritual_services_categories', 'f8ee8fdb-5b39-4447-a875-2428c7e35303', 'See All', '', '', '', '', '', '/services?category=protection-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('5ed619ce-6af1-4326-8c8e-91aac3358505', 'spiritual_services_categories', null, 'Employees Talismans', '', '', '', '', '', '/services?category=employees-talismans', 'Briefcase', '', '#0891b2', '#ffffff', '#0891b2', 6, 'active'),
  ('c099055b-d273-4d36-8d36-d2b77477db88', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'For Strict Boss', '', '', '', '', '', '/services?category=employees-talismans&service=for-strict-boss', 'Briefcase', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('4b11c17f-5783-4025-8e90-2cfe971d0742', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'For Promotion', '', '', '', '', '', '/services?category=employees-talismans&service=for-promotion', 'Briefcase', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('7aff67be-ed0e-4046-99b6-ca631d359220', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Make Boss Nice', '', '', '', '', '', '/services?category=employees-talismans&service=make-boss-nice', 'Briefcase', '', '#00b48f', '#ffffff', '#00b48f', 2, 'active'),
  ('b9595d08-4d1b-4612-8b4c-2f442adeb788', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Jealous Co-Workers', '', '', '', '', '', '/services?category=employees-talismans&service=jealous-co-workers', 'Briefcase', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('28d054e9-06c5-4d73-afd5-b3bc79b76d33', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'Salary and Commission', '', '', '', '', '', '/services?category=employees-talismans&service=salary-and-commission', 'Briefcase', '', '#f97316', '#ffffff', '#f97316', 4, 'active'),
  ('83427944-87fe-49e2-b5bd-7fdd1926ca81', 'spiritual_services_categories', '5ed619ce-6af1-4326-8c8e-91aac3358505', 'See All', '', '', '', '', '', '/services?category=employees-talismans', 'ArrowUpRight', '', '#9e164a', '#ffffff', '#9e164a', 5, 'active'),
  ('955a5120-7b48-4a03-a3b1-1040820dc7da', 'spiritual_services_grid', null, 'ROHANI ILAJ & SHIFA', 'Quranic healing for spiritual & physical distress', '', '', '', '', '/services', 'ShieldCheck', '', '#8b3dff', '#ffffff', '#8b3dff', 0, 'active'),
  ('84745f5a-bd82-4d4a-a42a-fa60ecf54e23', 'spiritual_services_grid', null, 'ISTIKHARA', 'Prophetic spiritual guidance for life decisions', '', '', 'Free Service', '#2563eb', '/istikhara', 'Compass', '', '#2563eb', '#ffffff', '#2563eb', 1, 'active'),
  ('116b82da-3d28-405b-9ad1-991edfd766b7', 'spiritual_services_grid', null, 'QURANI TAWEEZAT', 'Authentic hand-written taweez & sacred naqsh', '', '', '', '', '/store?category=Qurani%20Taweezat', 'ScrollText', '', '#00d084', '#ffffff', '#00d084', 2, 'active'),
  ('a19bcf7d-501d-45d2-83d0-48be2f528fc2', 'spiritual_services_grid', null, 'PERSONALIZED SACRED DHIKR/ISME AZAM', 'Personalized divine names calculation & recitation', '', '', '', '', '/ism-e-azam', 'Crown', '', '#00b4d8', '#ffffff', '#00b4d8', 3, 'active'),
  ('72455b0d-8f00-46a1-b44d-773591b215fe', 'spiritual_services_grid', null, 'SCHOLAR CONSULTATION', 'Direct 1-on-1 private spiritual scholar guidance', '', '', 'WhatsApp Live', '#06b6d4', '/contact', 'MessageCircle', '', '#06b6d4', '#ffffff', '#06b6d4', 4, 'active'),
  ('090598be-bedf-4a12-8e02-925fdf88782a', 'spiritual_services_grid', null, 'SUBMIT PRAY REQUEST', 'Join 24,850+ believers in weekly collective prayers', '', '', '', '', '/dua', 'HandHeart', '', '#3b82f6', '#ffffff', '#3b82f6', 5, 'active'),
  ('064a70c4-e009-4fc1-8151-93c1261ca044', 'spiritual_services_grid', null, 'HIKMAT MEDICINES', 'Traditional pure herbal & Unani shifa formulas', '', '', '', '', '/store?category=Hikmat%20Medicines', 'Pill', '', '#0284c7', '#ffffff', '#0284c7', 6, 'active'),
  ('0631e3d8-aab1-448a-ae2f-5f78f625533d', 'spiritual_services_grid', null, 'SPIRITUAL RINGS', 'Blessed Aqeeq, Feroza & energized sacred rings', '', '', 'Energized', '#1e293b', '/store?category=Spiritual%20Rings', 'Gem', '', '#1e293b', '#ffffff', '#1e293b', 7, 'active'),
  ('f1a09cbc-cceb-4d8d-9ece-27df81dc2b21', 'spiritual_services_grid', null, 'MEDITATION', 'Heart tranquility, mindfulness & divine remembrance', '', '', '', '', '/dashboard?tab=muraqba', 'Brain', '', '#f97316', '#ffffff', '#f97316', 8, 'active'),
  ('6fbe0e50-7827-4b13-8abb-dffe1d0ebb0a', 'spiritual_services_grid', null, 'SPECIAL SPIRITUAL KITS', 'Complete all-in-one protection & barakah packages', '', '', '', '', '/store?category=Spiritual%20Kits', 'Sparkles', '', '#f43f5e', '#ffffff', '#f43f5e', 9, 'active'),
  ('9028173c-95ec-476d-b03c-a5371cd5a647', 'aura_healing', null, 'Emotional & Spiritual Aura Detox', 'A deep spiritual reset that releases stored grief, anxiety, and spiritual fatigue so your mind and soul can regain natural balance.', '', '', '', '', '/contact', 'Wind', '', '#06b6d4', '#ffffff', '#06b6d4', 0, 'active'),
  ('17872376-26d9-45d9-8b31-d1bdbacbf4af', 'aura_healing', null, 'Home & Workplace Aura Cleansing', 'Purifying living spaces, bedrooms, or business premises from heavy energy, frequent arguments, and spiritual disturbances to restore harmony and barakah.', '', '', '', '', '/contact', 'Home', '', '#f97316', '#ffffff', '#f97316', 1, 'active'),
  ('e09988c5-3b01-4a76-b1fb-82474eb1f6b3', 'aura_healing', null, 'Aura Protection Talisman', 'A personalized sacred Naqsh prepared with specific Quranic verses and your name to serve as a continuous spiritual shield wherever you go.', '', '', '', '', '/contact', 'ShieldCheck', '', '#2563eb', '#ffffff', '#2563eb', 2, 'active'),
  ('ca57e042-0e56-49b1-8fde-50854c7d98a0', 'aura_healing', null, 'Positive Energy & Attraction Aura', 'Spiritual alignment aimed at enhancing your natural charisma, warmth, and social harmony so people respond to you with respect and kindness.', '', '', '', '', '/contact', 'Sun', '', '#eab308', '#ffffff', '#eab308', 3, 'active'),
  ('61f849c0-0d14-4b80-8629-2a3205c904fe', 'aura_healing', null, 'Remove Negative Energy from Aura', 'Targeted spiritual clearing designed to extract lingering heaviness, bad luck, and emotional exhaustion absorbed from toxic people or stressful environments.', '', '', '', '', '/contact', 'Eraser', '', '#64748b', '#ffffff', '#64748b', 4, 'active'),
  ('8518565c-9fd0-47af-87ce-ca3dc49df925', 'our_impact', null, 'Sponsor a Sacred Quran Preservation Box (Sadaqah Jariyah)', 'A lasting Sadaqah Jariyah that keeps the Quran preserved for generations', 'Help protect sacred Islamic pages from disrespect. Sponsor a dedicated Quran Box in Lahore inscribed with your name or a loved one’s name—our ground team collects and preserves every page with utmost reverence.', 'Contribution: $5 per Box (Photo proof sent to you)', '', '', '', 'BookOpen', '', '#00b48f', '#ffffff', '#00b48f', 0, 'active'),
  ('bc72ccad-7758-4db6-9b09-bbb8a94294cf', 'our_impact', null, 'Gift the Reward of Dhikr — $1 per Digital Tasbih Counter', 'Fund unlimited dhikr and share endlessly in its reward', 'Put a digital Tasbih counter in the hands of a believer and earn continuous spiritual reward every time they remember Allah. A simple $1 gift sparks thousands of daily prayers.', 'Contribution: $1 per Counter (or $10 for 10 Counters)', '', '', '', 'Gift', '', '#8b3dff', '#ffffff', '#8b3dff', 1, 'active'),
  ('f5aa56c4-95cc-49af-9e14-45f599df5c66', 'our_impact', null, 'Direct Sadaqah & Family Relief Distribution', 'Deliver direct relief and support to families in need', '100% of your Sadaqah reaches verified, deserving families in Pakistan for daily food, cash, groceries, and essential household support—delivered with dignity and video transparency.', 'Contribution: $10, $25, $50, or Any Custom Amount', '', '', '', 'HandHeart', '', '#f82b7b', '#ffffff', '#f82b7b', 2, 'active'),
  ('1e6b2fec-f900-424f-b1f0-5f40dea77eaa', 'our_impact', null, 'Urgent Medical Aid & Doctor Fee Support (On-Need Basis)', 'Cover urgent doctor fees and medical expenses on a need basis', 'When an underprivileged patient cannot afford life-saving medicines or a doctor’s consultation fee, your donation steps in immediately. Executed strictly on an urgent, case-by-case need basis to restore health and hope.', 'Contribution: Any Amount (General Medical Fund)', '', '', '', 'Stethoscope', '', '#2563eb', '#ffffff', '#2563eb', 3, 'active'),
  ('e4389040-503d-4817-a97a-ff08c4a2b221', 'our_impact', null, 'Burial Assistance & Grave Restoration', 'Support dignified burials and restore neglected graves', 'When an underprivileged family loses a loved one, we step in to help cover essential burial and shroud (Kafan-Dafan) expenses so the deceased is laid to rest with full Islamic honor. Whenever a need arises, we also restore and reinforce damaged or neglected graves to preserve the dignity of the departed as an act of lasting Sadaqah Jariyah.', 'Contribution: Any Amount (Burial & Grave Care Fund)', '', '', '', 'Landmark', '', '#475569', '#ffffff', '#475569', 4, 'active')
on conflict (id) do nothing;
