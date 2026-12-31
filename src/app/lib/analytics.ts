import { supabase } from './supabase';

type PageSource = 'direct' | 'internal' | 'referral' | 'xiaohongshu' | 'search' | 'github' | 'share' | 'social' | 'campaign';
type LinkSource = 'example' | 'default' | 'manual' | 'imported' | 'unclassified';
type AuthEntry = 'direct' | 'save' | 'import' | 'membership' | 'account';
type AuthStep = 'sign_in' | 'sign_up' | 'verify_sign_up';
type ImportSource = 'bookmarks' | 'share_code';
export type FailureReason = 'validation' | 'quota' | 'network' | 'unknown' | 'sign_in_required'
  | 'invalid_file' | 'file_limit' | 'empty_file' | 'share_unavailable' | 'duplicate'
  | 'missing_category' | 'busy' | 'not_confirmed' | 'invalid_code' | 'rate_limit' | 'captcha';
type Outcome = { status: 'success' } | { status: 'failure'; reason: FailureReason };
type Flow = { flowId?: string };
type ImportFlow = Flow & { source: ImportSource };
type AuthFlow = Flow & { entry: AuthEntry; source: AuthStep };
type Events = {
  page_view: { source: PageSource };
  link_open: Flow & { entry: 'home_card' | 'site_search'; source: LinkSource };
  site_search_result: Flow & { count: number };
  web_search_submit: { source: 'google' | 'baidu' | 'bing' };
  link_add_open: Flow;
  link_add_submit: Flow;
  link_add_result: Flow & Outcome;
  import_open: Flow;
  import_parse_submit: ImportFlow;
  import_parse_result: ImportFlow & Outcome & { count?: number };
  import_submit: ImportFlow & { count: number };
  import_result: ImportFlow & Outcome & { count: number };
  auth_prompt_view: { entry: AuthEntry };
  auth_prompt_continue: { entry: AuthEntry };
  auth_submit: AuthFlow;
  auth_result: AuthFlow & Outcome;
  signup_complete: Flow & { entry: AuthEntry };
};

const BROWSER_KEY = 'dash-analytics-browser-id';
const AUTH_ENTRY_KEY = 'dash-analytics-auth-entry';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUTH_ENTRIES: readonly string[] = ['direct', 'save', 'import', 'membership', 'account'];
const LIVE_HOSTS = ['dash-navigation.site', 'www.dash-navigation.site'];
let inMemoryBrowserId: string | undefined;

export function newAnalyticsFlow() {
  return globalThis.crypto?.randomUUID?.();
}

function browserId() {
  try {
    const id = localStorage.getItem(BROWSER_KEY);
    if (id && UUID_PATTERN.test(id)) return id;
    inMemoryBrowserId ??= newAnalyticsFlow();
    if (inMemoryBrowserId) localStorage.setItem(BROWSER_KEY, inMemoryBrowserId);
  } catch {
    inMemoryBrowserId ??= newAnalyticsFlow();
  }
  return inMemoryBrowserId;
}

export function analyticsAuthEntry(): AuthEntry {
  try {
    const entry = sessionStorage.getItem(AUTH_ENTRY_KEY);
    if (entry && AUTH_ENTRIES.includes(entry)) return entry as AuthEntry;
  } catch { /* Storage can be disabled. */ }
  return 'direct';
}

export function setAnalyticsAuthEntry(entry: AuthEntry) {
  try {
    if (entry === 'direct') sessionStorage.removeItem(AUTH_ENTRY_KEY);
    else sessionStorage.setItem(AUTH_ENTRY_KEY, entry);
  } catch { /* Storage can be disabled. */ }
}

export function analyticsPageSource(): PageSource {
  const source = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
  const campaigns: Record<string, PageSource> = {
    xiaohongshu: 'xiaohongshu', xhs: 'xiaohongshu', rednote: 'xiaohongshu',
    share: 'share', invite: 'share', friend: 'share',
    github: 'github', google: 'search', bing: 'search', baidu: 'search',
    wechat: 'social', reddit: 'social', bilibili: 'social', zhihu: 'social', x: 'social',
  };
  if (source) return Object.prototype.hasOwnProperty.call(campaigns, source) ? campaigns[source] : 'campaign';
  if (!document.referrer) return 'direct';

  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin === location.origin) return 'internal';
    const host = referrer.hostname.replace(/^www\./, '');
    if (/(^|\.)(xiaohongshu\.com|xhslink\.com|rednote\.com)$/.test(host)) return 'xiaohongshu';
    if (/(^|\.)(google\.[a-z.]+|bing\.com|baidu\.com)$/.test(host)) return 'search';
    if (host === 'github.com') return 'github';
    if (/(^|\.)(weixin\.qq\.com|reddit\.com|zhihu\.com|bilibili\.com|x\.com|twitter\.com)$/.test(host)) return 'social';
  } catch { return 'direct'; }
  return 'referral';
}

export function analyticsFailure(error: unknown): FailureReason {
  const cause = error as { code?: string; message?: string; name?: string; status?: number } | null;
  const code = cause?.code;
  const message = cause?.message ?? '';
  if (message.includes('QUOTA_')) return 'quota';
  if (code === 'otp_expired' || code === 'bad_otp') return 'invalid_code';
  if (cause?.status === 429) return 'rate_limit';
  if (code === 'captcha_failed' || /captcha|turnstile/i.test(message)) return 'captcha';
  if (cause?.name === 'AuthRetryableFetchError' || /failed to fetch|network|load failed/i.test(message)) return 'network';
  if (code === '22023' || code === '23514' || code === 'validation_failed') return 'validation';
  return 'unknown';
}

export function isDashAnalyticsEnabled() {
  return import.meta.env.PROD && LIVE_HOSTS.includes(location.hostname)
    && navigator.doNotTrack !== '1'
    && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}

export function trackAnalytics<Name extends keyof Events>(event: Name, data: Events[Name]) {
  if (!isDashAnalyticsEnabled()) return;
  const id = browserId();
  if (!id) return;

  const pathname = location.pathname.replace(/\/+$/, '');
  const page = pathname === '' ? 'home' : pathname === '/categories' ? 'categories' : pathname === '/login' ? 'login' : 'other';
  const fields = data as { entry?: string; source?: string; status?: string; reason?: string; count?: number; flowId?: string };
  // Analytics never blocks a navigation or a save.
  void Promise.resolve(supabase.rpc('record_dash_analytics_event', {
    p_event: event,
    p_browser_id: id,
    p_page: page,
    p_device: matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop',
    p_entry: fields.entry ?? null,
    p_source: fields.source ?? null,
    p_status: fields.status ?? null,
    p_reason: fields.reason ?? null,
    p_item_count: fields.count ?? null,
    p_flow_id: fields.flowId ?? null,
  })).catch(() => {});
}