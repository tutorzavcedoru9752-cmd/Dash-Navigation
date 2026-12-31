create schema if not exists dash_analytics;
revoke all on schema dash_analytics from public;
grant usage on schema dash_analytics to anon, authenticated;

create table dash_analytics.events (
  recorded_at timestamptz not null default clock_timestamp(),
  browser_id uuid not null,
  account_id uuid references auth.users(id) on delete set null,
  event_name text not null check (event_name in (
    'page_view', 'link_open', 'site_search_result', 'web_search_submit',
    'link_add_open', 'link_add_submit', 'link_add_result',
    'import_open', 'import_parse_submit', 'import_parse_result', 'import_submit', 'import_result',
    'auth_prompt_view', 'auth_prompt_continue', 'auth_submit', 'auth_result', 'signup_complete'
  )),
  page text not null check (page in ('home', 'categories', 'login', 'other')),
  device text not null check (device in ('mobile', 'desktop')),
  entry text check (entry in ('home_card', 'site_search', 'direct', 'save', 'import', 'membership', 'account')),
  source text check (source in (
    'direct', 'internal', 'referral', 'xiaohongshu', 'search', 'github', 'share', 'social', 'campaign',
    'example', 'default', 'manual', 'imported', 'unclassified', 'google', 'baidu', 'bing',
    'bookmarks', 'share_code', 'sign_in', 'sign_up', 'verify_sign_up'
  )),
  status text check (status in ('success', 'failure')),
  reason text check (reason in (
    'validation', 'quota', 'network', 'unknown', 'sign_in_required',
    'invalid_file', 'file_limit', 'empty_file', 'share_unavailable', 'duplicate',
    'missing_category', 'busy', 'not_confirmed', 'invalid_code', 'rate_limit', 'captcha'
  )),
  item_count integer check (item_count between 0 and 1000000),
  flow_id uuid,
  check ((status is not distinct from 'failure') = (reason is not null))
);

create index dash_analytics_events_browser_time_idx on dash_analytics.events (browser_id, recorded_at);
create index dash_analytics_events_name_time_idx on dash_analytics.events (event_name, recorded_at);
create index dash_analytics_events_account_idx on dash_analytics.events (account_id) where account_id is not null;

alter table dash_analytics.events enable row level security;
revoke all on dash_analytics.events from public, anon, authenticated;
grant insert (
  browser_id, account_id, event_name, page, device, entry, source, status, reason, item_count, flow_id
) on dash_analytics.events to anon, authenticated;

create policy dash_analytics_insert on dash_analytics.events
  for insert to anon, authenticated
  with check (
    account_id is not distinct from (
      select case when auth.jwt()->>'is_anonymous' = 'true' then null::uuid else auth.uid() end
    )
  );

create function public.record_dash_analytics_event(
  p_event text, p_browser_id uuid, p_page text, p_device text, p_entry text, p_source text,
  p_status text, p_reason text, p_item_count integer, p_flow_id uuid
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into dash_analytics.events (
    event_name, browser_id, account_id, page, device, entry, source, status, reason, item_count, flow_id
  )
  values (
    p_event, p_browser_id,
    case when auth.jwt()->>'is_anonymous' = 'true' then null::uuid else auth.uid() end,
    p_page, p_device, p_entry, p_source, p_status, p_reason, p_item_count, p_flow_id
  );
$$;

revoke all on function public.record_dash_analytics_event(
  text, uuid, text, text, text, text, text, text, integer, uuid
) from public, anon, authenticated;
grant execute on function public.record_dash_analytics_event(
  text, uuid, text, text, text, text, text, text, integer, uuid
) to anon, authenticated;
