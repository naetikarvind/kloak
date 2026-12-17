/**
 * Kloak Browser Extension — Cross-Site Session Guardian & Conflict Guardrail Engine
 * Monitors website auth cookies, web-app SDK hooks, JWT `exp` claims, and login redirects.
 *
 * Security Invariants:
 * 1. Never reads/transmits raw passwords for silent replay or stores them in extension storage.
 * 2. Silent auto-login is restricted strictly to OAuth 2.0 / OIDC refresh grants within hard caps.
 * 3. Any MFA requirement, token revocation, or missing grant fails closed to interactive re-login prompt.
 */

export type SessionReauthMode = 'notify_only' | 'auto_oauth_refresh' | 'assisted_reauth';
export type SessionAuthMechanism = 'password_mfa' | 'oauth2_oidc' | 'sso_passive' | 'cookie_timer';
export type SessionStatus = 'active' | 'expiring_soon' | 'expired' | 'refreshing' | 'revoked';
export type SessionSignalSource =
  | 'cookie_expiry'
  | 'jwt_claim'
  | 'webapp_hook'
  | 'http_401'
  | 'login_redirect'
  | 'item_timer'
  | 'oauth_token';

export interface ExtensionSessionPolicy {
  enabled: boolean;
  reauthMode: SessionReauthMode;
  authMechanism: SessionAuthMechanism;
  sessionTtlMinutes: number;
  idleTimeoutMinutes: number;
  hardMaxLifetimeMinutes: number;
  notifyLeadMinutes: number;
  tokenEndpoint?: string;
  loginUrl?: string;
  lastAuthenticatedAt?: string;
  lastRefreshedAt?: string;
  reuseDetected?: boolean;
}

export interface SessionMonitorSettings {
  enabled: boolean;
  warnMinutes: number;
  defaultTtlMinutes: number;
  hardMaxLifetimeMinutes: number;
  autoOAuthRefresh: boolean;
  desktopNotifications: boolean;
}

export const DEFAULT_SESSION_MONITOR_SETTINGS: SessionMonitorSettings = {
  enabled: true,
  warnMinutes: 5,
  defaultTtlMinutes: 0,
  hardMaxLifetimeMinutes: 480,
  autoOAuthRefresh: true,
  desktopNotifications: true,
};

export interface ExtensionTrackedSession {
  id: string;
  itemId?: string;
  appTitle: string;
  url: string;
  domain: string;
  tabId?: number;
  cookieStoreId?: string;
  signalScope?: 'tab' | 'store';
  authMechanism: SessionAuthMechanism;
  reauthMode: SessionReauthMode;
  status: SessionStatus;
  source: SessionSignalSource;
  startedAt: string;
  lastActivityAt: string;
  expiresAt?: string;
  hardDeadlineAt?: string;
  lastRefreshedAt?: string;
  refreshCount: number;
  lastError?: string;
}

export interface ExtensionSessionAlert {
  id: string;
  sessionId: string;
  itemId?: string;
  appTitle: string;
  domain: string;
  tabId?: number;
  cookieStoreId?: string;
  sharedDedupKey?: string;
  loginUrl: string;
  reauthMode: SessionReauthMode;
  severity: 'warning' | 'expired' | 'security_revoked';
  message: string;
  secondsRemaining: number;
  createdAt: string;
  dismissed: boolean;
  canOAuthRefresh: boolean;
}

export interface SessionGuardrailEvaluation {
  decision: 'HEALTHY' | 'AUTO_REFRESH' | 'WARN_PRE_EXPIRY' | 'PROMPT_EXPIRED' | 'REVOKE_SECURITY';
  secondsRemaining: number;
  hardCapReached: boolean;
  idleExceeded: boolean;
  canSilentRefresh: boolean;
  reason: string;
}

const IGNORED_COOKIE_PATTERN =
  /^(_ga|_gid|_gat|_fbp|_fbc|_hj|_clck|_clsk|amplitude|mixpanel|intercom|crisp|hubspot|ajs_|optimizely|segment|__cf_bm|cf_clearance|cf_chl_|_cfuvid)/i;

const NON_SESSION_AUTH_NOISE_PATTERN =
  /(^|[._-])(csrf|xsrf|state|nonce|pkce|verifier|challenge|clearance|consent|banner|locale|lang|redirect|return_to|callback|analytics|telemetry|ab_test|ab_sess|anon|anonymous|guest|visitor|tracking|device_id|fingerprint|captcha|bot)($|[._-])/i;

const LOGOUT_COOKIE_VALUE_PATTERN = /^(0|false|no|off|null|none|undefined|logged_out)$/i;

const AUTH_COOKIE_PATTERN =
  /(^|[._-])(sess|session|sessionid|phpsessid|jsessionid|asp\.net_sessionid|connect\.sid|auth|auth_token|access_token|id_token|refresh_token|jwt|logged_in|gh_sess|user_session|remember_user|next-auth\.session|__session|__host-session)($|[._-])/i;

// Tier 1: Server-enforced session / refresh credentials (excludes marker cookies like logged_in/remember_user and short access_tokens)
const PRIMARY_SESSION_COOKIE_PATTERN =
  /(^|[._-])(refresh_token|session|sessionid|phpsessid|jsessionid|asp\.net_sessionid|connect\.sid|user_session|gh_sess|next-auth\.session|__session|__host-session)($|[._-])/i;

const EPHEMERAL_TOKEN_COOKIE_PATTERN =
  /(^|[._-])(access_token|id_token|jwt)($|[._-])/i;

export function isAuthSessionCookie(cookieName: string, cookieValue?: string): boolean {
  if (!cookieName || IGNORED_COOKIE_PATTERN.test(cookieName) || NON_SESSION_AUTH_NOISE_PATTERN.test(cookieName)) {
    return false;
  }
  if (!AUTH_COOKIE_PATTERN.test(cookieName)) return false;
  if (
    typeof cookieValue === 'string' &&
    /(^|[._-])(logged_in|is_logged_in|authenticated)($|[._-])/i.test(cookieName) &&
    LOGOUT_COOKIE_VALUE_PATTERN.test(cookieValue.trim())
  ) {
    return false;
  }
  return true;
}

export interface CookieLike {
  name: string;
  value?: string;
  expirationDate?: number;
  session?: boolean;
}

export interface CookieSessionResolution {
  hasAuthSession: boolean;
  isBrowserSessionOnly: boolean;
  expiresAtMs?: number;
  source: 'cookie_expiry' | 'jwt_claim';
}

/**
 * Selects the true session timeout across all auth cookies on an origin:
 * 1) Server-backed session/refresh cookies (`user_session`, `connect.sid`, `refresh_token`, etc.)
 * 2) Auth marker cookies (`logged_in`, `remember_user`, `auth`, `auth_token`)
 * 3) Token cookies (`access_token`, `id_token`, `jwt`) when no session/marker cookie exists
 * Prevents short rotating tokens or long UI hints from misreporting healthy sites.
 */
export function resolveCookieSessionTimeout(
  cookies: CookieLike[],
  nowMs: number = Date.now()
): CookieSessionResolution {
  const nowSec = nowMs / 1000;
  const activeAuthCookies = (cookies || []).filter((c) => {
    if (!isAuthSessionCookie(c?.name || '', c?.value)) return false;
    if (typeof c.expirationDate === 'number') {
      return c.expirationDate > nowSec;
    }
    return true;
  });

  if (activeAuthCookies.length === 0) {
    return { hasAuthSession: false, isBrowserSessionOnly: false, source: 'cookie_expiry' };
  }

  const tier1Cookies = activeAuthCookies.filter((c) => PRIMARY_SESSION_COOKIE_PATTERN.test(c.name));
  const tier2Cookies = activeAuthCookies.filter(
    (c) => !PRIMARY_SESSION_COOKIE_PATTERN.test(c.name) && !EPHEMERAL_TOKEN_COOKIE_PATTERN.test(c.name)
  );
  const candidates =
    tier1Cookies.length > 0
      ? tier1Cookies
      : tier2Cookies.length > 0
        ? tier2Cookies
        : activeAuthCookies;

  const sessionScoped = candidates.filter((c) => c.session === true || typeof c.expirationDate !== 'number');
  const persistentCandidates = candidates.filter((c) => typeof c.expirationDate === 'number' && c.expirationDate > nowSec);

  const hasLongPersistentPrimary = persistentCandidates.some(
    (c) => (c.expirationDate! - nowSec) > 3600
  );

  // If the governing session relies purely on browser-session cookies (no long persistent cookie),
  // keep tracking actively without inventing a false countdown from transient cookies.
  if (sessionScoped.length > 0 && !hasLongPersistentPrimary && (tier1Cookies.length > 0 || tier2Cookies.length > 0)) {
    let soloJwtExp: number | null = null;
    if (activeAuthCookies.length === 1) {
      const exp = tryExtractJwtExpMs(sessionScoped[0].value || '');
      if (exp && exp > nowMs) soloJwtExp = exp;
    }
    if (soloJwtExp) {
      return {
        hasAuthSession: true,
        isBrowserSessionOnly: false,
        expiresAtMs: soloJwtExp,
        source: 'jwt_claim',
      };
    }
    return {
      hasAuthSession: true,
      isBrowserSessionOnly: true,
      source: 'cookie_expiry',
    };
  }

  if (persistentCandidates.length === 0) {
    return { hasAuthSession: true, isBrowserSessionOnly: true, source: 'cookie_expiry' };
  }

  // Pick the longest active cookie within the governing tier so a short rolling token
  // never overrides a valid primary session or refresh cookie in the same tier.
  let chosenCookie = persistentCandidates[0];
  let bestExpiryMs = chosenCookie.expirationDate! * 1000;
  for (const c of persistentCandidates) {
    const expMs = c.expirationDate! * 1000;
    if (expMs > bestExpiryMs) {
      bestExpiryMs = expMs;
      chosenCookie = c;
    }
  }

  let source: 'cookie_expiry' | 'jwt_claim' = 'cookie_expiry';
  const hasRefreshOrPersistentSibling = activeAuthCookies.length > 1;
  if (!hasRefreshOrPersistentSibling) {
    const jwtExp = tryExtractJwtExpMs(chosenCookie.value || '');
    if (jwtExp && jwtExp > nowMs && jwtExp < bestExpiryMs) {
      bestExpiryMs = jwtExp;
      source = 'jwt_claim';
    }
  }

  return {
    hasAuthSession: true,
    isBrowserSessionOnly: false,
    expiresAtMs: bestExpiryMs,
    source,
  };
}

const LOGIN_PAGE_PATH_PATTERN =
  /\/(login|signin|sign-in|log-in|auth\/login|auth\/signin|sso\/login|register|signup|sign-up|forgot-password|reset-password)(\/|$|\?|#)/i;

const LOGIN_SUBDOMAIN_PATTERN = /^(login|signin|sign-in|log-in|sso)\./i;

const LOGOUT_PAGE_PATH_PATTERN =
  /\/(logout|signout|sign-out|log-out|session\/destroy|endsession)(\/|$|\?|#)/i;

export function isLoginPageUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return LOGIN_PAGE_PATH_PATTERN.test(parsed.pathname) || LOGIN_SUBDOMAIN_PATTERN.test(parsed.hostname);
  } catch {
    return LOGIN_PAGE_PATH_PATTERN.test(urlStr);
  }
}

export function isLogoutPageUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return LOGOUT_PAGE_PATH_PATTERN.test(parsed.pathname);
  } catch {
    return LOGOUT_PAGE_PATH_PATTERN.test(urlStr);
  }
}

export function normalizeDomainHost(domain: string): string {
  return (domain || '').trim().toLowerCase().replace(/^www\./, '');
}

export function isExactHostMatch(domainA: string, domainB: string): boolean {
  const a = normalizeDomainHost(domainA);
  const b = normalizeDomainHost(domainB);
  return Boolean(a && b && a === b);
}

/**
 * Builds a deterministic per-tab session ID when tabId is known so separate tabs
 * on the same website never overwrite each other's timers, statuses, or alerts.
 */
export function buildTrackedSessionId(params: {
  domain: string;
  itemId?: string;
  tabId?: number;
  explicitSessionId?: string;
}): string {
  if (params.explicitSessionId) return params.explicitSessionId;
  const host = normalizeDomainHost(params.domain) || 'site';
  const base = `${host}:${params.itemId || 'site'}`;
  if (typeof params.tabId === 'number' && Number.isFinite(params.tabId) && params.tabId >= 0) {
    return `${base}:tab-${Math.trunc(params.tabId)}`;
  }
  return base;
}

export function parseTabIdFromSessionId(sessionId: string): number | undefined {
  const match = /:tab-(\d+)$/.exec(sessionId || '');
  if (!match) return undefined;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function isSharedStoreSignalSource(
  source: SessionSignalSource,
  signalScope?: 'tab' | 'store'
): boolean {
  if (signalScope === 'tab') return false;
  if (signalScope === 'store') return true;
  return source === 'cookie_expiry' || source === 'oauth_token';
}

export function getSharedAlertDedupKey(params: {
  domain: string;
  cookieStoreId?: string;
  severity: string;
}): string {
  const storeKey = params.cookieStoreId || 'default';
  const host = normalizeDomainHost(params.domain) || 'site';
  return `${storeKey}:${host}:${params.severity}`;
}

export function shouldSuppressSessionAlert(params: {
  url: string;
  hasPasswordForm?: boolean;
  hasVerificationStep?: boolean;
  wasAuthed?: boolean;
  isPendingSignIn?: boolean;
}): boolean {
  if (isLoginPageUrl(params.url)) return true;
  if (params.isPendingSignIn && (params.hasPasswordForm || params.hasVerificationStep)) return true;
  if ((params.hasPasswordForm || params.hasVerificationStep) && !params.wasAuthed) return true;
  return false;
}

export function domainsMatch(domainA: string, domainB: string): boolean {
  const a = normalizeDomainHost(domainA);
  const b = normalizeDomainHost(domainB);
  if (!a || !b) return false;
  return a === b || a.endsWith('.' + b) || b.endsWith('.' + a);
}

/**
 * Extracts only the numeric `exp` timestamp (ms) from a JWT string without exposing the raw token.
 */
export function tryExtractJwtExpMs(rawValue: string): number | null {
  if (!rawValue || typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim().replace(/^Bearer\s+/i, '');
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '==='.slice((b64.length + 3) % 4);
    const jsonStr = atob(padded);
    const payload = JSON.parse(jsonStr);
    if (typeof payload.exp === 'number' && payload.exp > 1_000_000_000) {
      return payload.exp * 1000;
    }
  } catch {
    return null;
  }
  return null;
}

export function extractDomainHost(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return urlStr.replace(/^https?:\/\//i, '').replace(/^www\./, '').split('/')[0].toLowerCase();
  }
}

export function evaluateSessionGuardrail(params: {
  session: ExtensionTrackedSession;
  item?: any;
  settings: SessionMonitorSettings;
  nowMs?: number;
  refreshBufferSec?: number;
}): SessionGuardrailEvaluation {
  const { session, item, settings, nowMs = Date.now(), refreshBufferSec = 90 } = params;
  const policy: ExtensionSessionPolicy | undefined = item?.sessionPolicy;

  if (policy?.reuseDetected || session.status === 'revoked') {
    return {
      decision: 'REVOKE_SECURITY',
      secondsRemaining: 0,
      hardCapReached: true,
      idleExceeded: false,
      canSilentRefresh: false,
      reason: 'Refresh token reuse or revocation detected; interactive login required.',
    };
  }

  const startedMs = Date.parse(session.startedAt) || nowMs;
  const lastActiveMs = Date.parse(session.lastActivityAt) || startedMs;

  const effectiveMode: SessionReauthMode = policy?.reauthMode ?? session.reauthMode ?? 'notify_only';
  const enforceHardLifetime =
    (typeof policy?.hardMaxLifetimeMinutes === 'number' && policy.hardMaxLifetimeMinutes > 0) ||
    session.source === 'oauth_token' ||
    effectiveMode === 'auto_oauth_refresh';

  const hardMaxMin = enforceHardLifetime
    ? (policy?.hardMaxLifetimeMinutes ?? settings.hardMaxLifetimeMinutes ?? 480)
    : 0;
  const idleMaxMin = policy?.idleTimeoutMinutes ?? 0;
  const warnMin = policy?.notifyLeadMinutes ?? settings.warnMinutes ?? 5;

  const hardDeadlineMs =
    enforceHardLifetime && session.hardDeadlineAt
      ? Date.parse(session.hardDeadlineAt)
      : hardMaxMin > 0
        ? startedMs + hardMaxMin * 60_000
        : Number.POSITIVE_INFINITY;

  const idleDeadlineMs = idleMaxMin > 0 ? lastActiveMs + idleMaxMin * 60_000 : Number.POSITIVE_INFINITY;

  const hardCapReached = Number.isFinite(hardDeadlineMs) && nowMs >= hardDeadlineMs;
  const idleExceeded = Number.isFinite(idleDeadlineMs) && nowMs >= idleDeadlineMs;

  let expiresAtMs = session.expiresAt ? Date.parse(session.expiresAt) : NaN;
  if (Number.isNaN(expiresAtMs) && policy?.sessionTtlMinutes && policy.sessionTtlMinutes > 0) {
    const baseMs = Date.parse(session.lastRefreshedAt || session.startedAt) || startedMs;
    expiresAtMs = baseMs + policy.sessionTtlMinutes * 60_000;
  }

  const secondsRemaining = Number.isFinite(expiresAtMs)
    ? Math.max(0, Math.round((expiresAtMs - nowMs) / 1000))
    : Number.POSITIVE_INFINITY;

  const isExplicitlyExpired =
    session.status === 'expired' ||
    session.source === 'http_401' ||
    session.source === 'login_redirect' ||
    (Number.isFinite(expiresAtMs) && nowMs >= expiresAtMs);

  const hasOAuthRefresh = Boolean(item?.oauth?.refreshToken);

  // Guardrail: never silently replay passwords; only OAuth refresh grants qualify within hard & idle limits
  const canSilentRefresh =
    settings.autoOAuthRefresh &&
    effectiveMode === 'auto_oauth_refresh' &&
    !hardCapReached &&
    !idleExceeded &&
    hasOAuthRefresh;

  if (hardCapReached) {
    return {
      decision: 'PROMPT_EXPIRED',
      secondsRemaining: 0,
      hardCapReached: true,
      idleExceeded,
      canSilentRefresh: false,
      reason: 'Max session lifetime reached; enforcing interactive sign-in.',
    };
  }

  if (canSilentRefresh && (isExplicitlyExpired || (Number.isFinite(secondsRemaining) && secondsRemaining <= refreshBufferSec))) {
    return {
      decision: 'AUTO_REFRESH',
      secondsRemaining: Number.isFinite(secondsRemaining) ? secondsRemaining : 0,
      hardCapReached: false,
      idleExceeded: false,
      canSilentRefresh: true,
      reason: 'Eligible for silent OAuth refresh token rotation.',
    };
  }

  if (isExplicitlyExpired) {
    return {
      decision: 'PROMPT_EXPIRED',
      secondsRemaining: 0,
      hardCapReached: false,
      idleExceeded,
      canSilentRefresh,
      reason: 'Session expired; interactive re-authentication required.',
    };
  }

  if (Number.isFinite(secondsRemaining) && secondsRemaining <= Math.max(60, warnMin * 60)) {
    return {
      decision: 'WARN_PRE_EXPIRY',
      secondsRemaining,
      hardCapReached: false,
      idleExceeded,
      canSilentRefresh,
      reason: `Session expires in ${Math.max(1, Math.ceil(secondsRemaining / 60))}m.`,
    };
  }

  return {
    decision: 'HEALTHY',
    secondsRemaining: Number.isFinite(secondsRemaining) ? secondsRemaining : -1,
    hardCapReached: false,
    idleExceeded,
    canSilentRefresh,
    reason: 'Session is active.',
  };
}
