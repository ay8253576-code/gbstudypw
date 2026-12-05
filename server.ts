import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import express, {type Request, type Response} from 'express';
import {
  BRAND_NAME,
  DEFAULT_UA,
  GB_MEDIA_PATH,
  HLS_SIGNING_QUERY_KEYS,
  HOP_BY_HOP_REQUEST_HEADERS,
  HOP_BY_HOP_RESPONSE_HEADERS,
  ICON_DIRECT_URL,
  ICON_LOCAL_PATH,
  ICON_PAGE_URL,
  PW_HOST,
  PW_ORIGIN,
  UI_HOST,
  UI_ORIGIN,
  extractHex24,
  isAllowedExternalMediaUrl,
  isHex24,
  isPrivateOrReservedIp,
  rewriteBrandAndOriginStrings,
  rewriteCspHeader,
  rewriteNtHtmlOrRsc,
  rewriteNtJsChunk,
  rewriteNtJsonResponse,
  shouldFallbackApiToPw,
  shouldFallbackPwToUi,
  shouldRouteApiToPwDirect,
} from './lib/gb-hybrid.ts';
import {DEFAULT_UI_CSS_PATHS, isFallbackUiPath, renderFallbackPageHtml} from './lib/gb-fallback-pages.ts';

let cachedUiCssPaths: string[] = DEFAULT_UI_CSS_PATHS;
function extractAndCacheCssPaths(html: string) {
  const matches = html.match(/\/_next\/static\/css\/[a-zA-Z0-9._-]+\.css/g);
  if (matches && matches.length > 0) {
    cachedUiCssPaths = [...new Set(matches)];
  }
}

let cachedIcon: {buffer: Buffer; contentType: string} | null = null;
let iconPromise: Promise<{buffer: Buffer; contentType: string}> | null = null;

const LOCAL_GB_ICON_PATH = path.resolve(process.cwd(), 'public/assets/aistudio/GB_STUDY_84f9063c.jpeg');

async function fetchIconAsset(): Promise<{buffer: Buffer; contentType: string}> {
  if (cachedIcon) return cachedIcon;
  if (iconPromise) return iconPromise;

  iconPromise = (async () => {
    try {
      if (fs.existsSync(LOCAL_GB_ICON_PATH)) {
        const buffer = await fs.promises.readFile(LOCAL_GB_ICON_PATH);
        cachedIcon = {buffer, contentType: 'image/jpeg'};
        return cachedIcon;
      }
    } catch {
      // Fallback to remote icon URL if local file read fails
    }

    try {
      const directRes = await fetch(ICON_DIRECT_URL, {
        headers: {'User-Agent': DEFAULT_UA},
      });
      if (directRes.ok) {
        const contentType = directRes.headers.get('content-type') || 'image/png';
        if (contentType.startsWith('image/')) {
          const buffer = Buffer.from(await directRes.arrayBuffer());
          cachedIcon = {buffer, contentType};
          return cachedIcon;
        }
      }
    } catch {
      // Fallback to ibb.co viewer page og:image
    }

    const pageRes = await fetch(ICON_PAGE_URL, {
      headers: {'User-Agent': DEFAULT_UA},
    });
    const html = await pageRes.text();
    const match = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
    if (!match || !match[1]) {
      throw new Error('Unable to resolve icon image URL');
    }
    const resolvedUrl = new URL(match[1]);
    if (resolvedUrl.protocol !== 'https:') {
      throw new Error('Invalid resolved icon protocol');
    }
    const imgRes = await fetch(resolvedUrl.toString(), {
      headers: {'User-Agent': DEFAULT_UA},
    });
    if (!imgRes.ok) {
      throw new Error(`Icon fetch failed with ${imgRes.status}`);
    }
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    const contentType = imgRes.headers.get('content-type') || 'image/png';
    cachedIcon = {buffer, contentType};
    return cachedIcon;
  })();

  try {
    return await iconPromise;
  } finally {
    iconPromise = null;
  }
}

function isHttpsRequest(req: Request): boolean {
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || '').toLowerCase();
  if (protoHeader.includes('https')) return true;
  if ((req.get('x-forwarded-ssl') || '').toLowerCase() === 'on') return true;
  const forwarded = (req.get('forwarded') || '').toLowerCase();
  if (forwarded.includes('proto=https')) return true;
  const origin = (req.get('origin') || '').toLowerCase();
  const referer = (req.get('referer') || '').toLowerCase();
  if (origin.startsWith('https://') || referer.startsWith('https://')) return true;
  const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
  const hostName = host.replace(/:\d+$/, '');
  if (
    hostName &&
    hostName !== 'localhost' &&
    hostName !== '127.0.0.1' &&
    hostName !== '0.0.0.0' &&
    hostName !== '[::1]'
  ) {
    return true;
  }
  return false;
}

function getProxyOrigin(req: Request): string {
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  const hostHeader = (req.get('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${hostHeader}`;
}

function parseCookieMap(cookieHeader: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map.set(key, val);
  }
  return map;
}

function serializeCookieMap(map: Map<string, string>): string {
  return Array.from(map.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function formatSetCookieForProxy(rawCookie: string, isHttps: boolean): string {
  const parts = rawCookie
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return rawCookie;

  const [nameValue, ...attrs] = parts;
  const filtered: string[] = [nameValue];
  let hasPath = false;

  for (const attr of attrs) {
    const lower = attr.toLowerCase();
    if (lower.startsWith('domain=')) continue;
    if (lower.startsWith('samesite=')) continue;
    if (lower === 'secure') continue;
    if (lower === 'partitioned') continue;
    if (lower.startsWith('path=')) hasPath = true;
    filtered.push(attr);
  }

  if (!hasPath) filtered.push('Path=/');
  if (isHttps) {
    filtered.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    filtered.push('SameSite=Lax');
  }
  return filtered.join('; ');
}

function buildCookieHeaderValue(name: string, value: string, maxAgeSeconds: number, isHttps: boolean): string {
  const attrs = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${maxAgeSeconds}`];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function buildVerifyCookieHeader(verifyValue: string, maxAgeSeconds: number, isHttps: boolean): string {
  const attrs = [`deltaverse_cf_verify=${verifyValue}`, 'Path=/', 'HttpOnly', `Max-Age=${maxAgeSeconds}`];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function buildAuthCookieHeader(name: string, value: string, maxAgeSeconds: number, isHttps: boolean): string {
  const attrs = [`${name}=${value}`, 'Path=/', 'HttpOnly', `Max-Age=${maxAgeSeconds}`];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function getUpstreamUserAgent(req: Request): string {
  const ua = req.get('user-agent') || '';
  if (ua.length >= 20 && /mozilla|chrome|safari|firefox|edg/i.test(ua) && !/headless/i.test(ua)) {
    return ua;
  }
  return DEFAULT_UA;
}

function buildUpstreamHeaders(
  req: Request,
  targetOrigin: string,
  targetHost: string,
  cookieOverride?: string,
): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_REQUEST_HEADERS.has(lower)) continue;
    headers[lower] = Array.isArray(value) ? value.join(', ') : value;
  }

  headers['host'] = targetHost;
  headers['user-agent'] = getUpstreamUserAgent(req);
  headers['accept-encoding'] = 'gzip, deflate';

  if (cookieOverride !== undefined) {
    if (cookieOverride) {
      headers['cookie'] = cookieOverride;
    } else {
      delete headers['cookie'];
    }
  }

  if (headers['origin'] || !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    headers['origin'] = targetOrigin;
  }

  const clientReferer = headers['referer'];
  if (clientReferer) {
    try {
      const refUrl = new URL(clientReferer);
      headers['referer'] = `${targetOrigin}${refUrl.pathname}${refUrl.search}`;
    } catch {
      headers['referer'] = `${targetOrigin}/study/batches`;
    }
  } else {
    headers['referer'] = `${targetOrigin}/study/batches`;
  }

  if (!headers['sec-fetch-site']) headers['sec-fetch-site'] = 'same-origin';
  if (!headers['sec-fetch-mode']) {
    headers['sec-fetch-mode'] = req.headers.accept?.includes('text/html') ? 'navigate' : 'cors';
  }
  if (!headers['sec-fetch-dest']) {
    headers['sec-fetch-dest'] = req.headers.accept?.includes('text/html') ? 'document' : 'empty';
  }

  return headers;
}

interface VerifySessionCache {
  dv: string;
  verifyValue: string;
  expiresAt: number;
  minutes: number;
}

interface GuestSessionCache {
  dv: string;
  verifyValue: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

const RUNTIME_CACHE_PATH = path.join(os.tmpdir(), 'gb-study-proxy-runtime-cache.json');
let cachedVerifySession: VerifySessionCache | null = null;
let cachedGuestSession: GuestSessionCache | null = null;
let verifyCooldownUntil = 0;
let verifyInFlightPromise: Promise<{
  ok: boolean;
  dvCookieSetHeader: string | null;
  verifyCookieSetHeader: string | null;
  verifyCookieValue: string | null;
  dvValue: string | null;
  minutes: number;
}> | null = null;
let guestInFlightPromise: Promise<GuestSessionCache | null> | null = null;

function decodeJwtExpiryMs(jwt: string, fallbackMinutes = 18): number {
  try {
    const parts = jwt.split('.');
    if (parts.length >= 2) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {exp?: number};
      if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
        return payload.exp * 1000;
      }
    }
  } catch {
    // Use fallback TTL
  }
  return Date.now() + fallbackMinutes * 60 * 1000;
}

function promoteVerifyToken(verifyValue: string, dvValue?: string): void {
  if (!verifyValue) return;
  const now = Date.now();
  const expiresAt = decodeJwtExpiryMs(verifyValue, 20);
  if (expiresAt - now <= 60_000) return;
  if (!cachedVerifySession || expiresAt > cachedVerifySession.expiresAt) {
    cachedVerifySession = {
      dv: dvValue || cachedVerifySession?.dv || crypto.randomUUID(),
      verifyValue,
      expiresAt,
      minutes: Math.max(1, Math.round((expiresAt - now) / 60_000)),
    };
    saveRuntimeCache();
  }
}

function loadRuntimeCache(): void {
  try {
    if (!fs.existsSync(RUNTIME_CACHE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(RUNTIME_CACHE_PATH, 'utf8')) as {
      verifySession?: VerifySessionCache | null;
      guestSession?: GuestSessionCache | null;
      verifyCooldownUntil?: number;
    };
    const now = Date.now();
    if (raw.verifySession && raw.verifySession.expiresAt - now > 60_000) {
      cachedVerifySession = raw.verifySession;
    }
    if (raw.guestSession && raw.guestSession.expiresAt - now > 60_000) {
      cachedGuestSession = raw.guestSession;
      if (!cachedVerifySession && raw.guestSession.verifyValue) {
        promoteVerifyToken(raw.guestSession.verifyValue, raw.guestSession.dv);
      }
    }
    if (typeof raw.verifyCooldownUntil === 'number' && raw.verifyCooldownUntil > now) {
      verifyCooldownUntil = raw.verifyCooldownUntil;
    }
  } catch {
    // Non-fatal
  }
}

function saveRuntimeCache(): void {
  try {
    fs.writeFileSync(
      RUNTIME_CACHE_PATH,
      JSON.stringify({
        verifySession: cachedVerifySession,
        guestSession: cachedGuestSession,
        verifyCooldownUntil,
      }),
      {mode: 0o600},
    );
  } catch {
    // Non-fatal
  }
}

function extractSetCookieValues(res: globalThis.Response): string[] {
  const getSetCookie = (res.headers as unknown as {getSetCookie?: () => string[]}).getSetCookie;
  return typeof getSetCookie === 'function' ? getSetCookie.call(res.headers) : [];
}

function extractCookieByName(cookies: string[], name: string): string | null {
  const prefix = `${name}=`;
  for (const raw of cookies) {
    if (raw.startsWith(prefix)) return raw;
  }
  return null;
}

function parseCookieValueFromSetHeader(rawCookie: string, name: string): string | null {
  const match = rawCookie.match(new RegExp(`^${name}=([^;]+)`));
  return match ? match[1] : null;
}

function dedupeSetCookies(cookies: string[]): string[] {
  const byName = new Map<string, string>();
  for (const cookie of cookies) {
    const eqIdx = cookie.indexOf('=');
    const name = eqIdx > 0 ? cookie.slice(0, eqIdx).trim() : cookie;
    byName.set(name, cookie);
  }
  return Array.from(byName.values());
}

function captureUpstreamSessionCookies(
  res: globalThis.Response,
  reqCookies?: Map<string, string>,
  isGuestCreate = false,
): void {
  const dvValue = reqCookies?.get('dv');
  const reqVerify = reqCookies?.get('deltaverse_cf_verify');
  if (reqVerify && res.ok) {
    promoteVerifyToken(reqVerify, dvValue);
  }

  const rawList = extractSetCookieValues(res);
  if (rawList.length === 0) return;

  const rawVerify = extractCookieByName(rawList, 'deltaverse_cf_verify');
  if (rawVerify) {
    const verifyValue = parseCookieValueFromSetHeader(rawVerify, 'deltaverse_cf_verify');
    if (verifyValue) promoteVerifyToken(verifyValue, dvValue);
  }

  if (isGuestCreate && res.ok) {
    const accessRaw = extractCookieByName(rawList, 'accessToken');
    const refreshRaw = extractCookieByName(rawList, 'refreshToken');
    const accessToken = accessRaw ? parseCookieValueFromSetHeader(accessRaw, 'accessToken') : null;
    const refreshToken = refreshRaw ? parseCookieValueFromSetHeader(refreshRaw, 'refreshToken') : '';
    if (accessToken) {
      cachedGuestSession = {
        dv: dvValue || cachedVerifySession?.dv || crypto.randomUUID(),
        verifyValue: reqVerify || cachedVerifySession?.verifyValue || '',
        accessToken,
        refreshToken: refreshToken || '',
        expiresAt: Math.min(decodeJwtExpiryMs(accessToken, 60 * 12), Date.now() + 6 * 60 * 60 * 1000),
      };
      saveRuntimeCache();
    }
  }
}

async function acquireFallbackVerifySession(
  req: Request,
  existingCookies: Map<string, string>,
  forceRefresh = false,
) {
  const isHttps = isHttpsRequest(req);
  const now = Date.now();

  if (!forceRefresh && cachedVerifySession && cachedVerifySession.expiresAt - now > 60_000) {
    const dvValue = existingCookies.get('dv') || cachedVerifySession.dv;
    const ttlSeconds = Math.max(60, Math.floor((cachedVerifySession.expiresAt - now) / 1000));
    return {
      ok: true,
      dvCookieSetHeader: existingCookies.get('dv') ? null : buildCookieHeaderValue('dv', dvValue, 63072000, isHttps),
      verifyCookieSetHeader: buildVerifyCookieHeader(cachedVerifySession.verifyValue, ttlSeconds, isHttps),
      verifyCookieValue: cachedVerifySession.verifyValue,
      dvValue,
      minutes: cachedVerifySession.minutes,
    };
  }

  if (now < verifyCooldownUntil) {
    return {
      ok: false,
      dvCookieSetHeader: null,
      verifyCookieSetHeader: null,
      verifyCookieValue: null,
      dvValue: existingCookies.get('dv') || null,
      minutes: 20,
    };
  }

  if (verifyInFlightPromise) {
    const shared = await verifyInFlightPromise;
    if (shared.ok && shared.verifyCookieValue && shared.dvValue) {
      const dvValue = existingCookies.get('dv') || shared.dvValue;
      return {
        ok: true,
        dvCookieSetHeader: existingCookies.get('dv') ? null : buildCookieHeaderValue('dv', dvValue, 63072000, isHttps),
        verifyCookieSetHeader: buildVerifyCookieHeader(shared.verifyCookieValue, shared.minutes * 60, isHttps),
        verifyCookieValue: shared.verifyCookieValue,
        dvValue,
        minutes: shared.minutes,
      };
    }
    return shared;
  }

  const ua = getUpstreamUserAgent(req);
  const cookies = new Map(existingCookies);
  let dvValue = !forceRefresh && cookies.get('dv') ? cookies.get('dv')! : crypto.randomUUID();
  let dvCreated = dvValue !== existingCookies.get('dv');
  cookies.set('dv', dvValue);

  verifyInFlightPromise = (async () => {
    const attemptFallback = async (attemptDv: string) => {
      const attemptCookies = new Map(cookies);
      attemptCookies.set('dv', attemptDv);
      const commonHeaders = {
        'content-type': 'application/json',
        'user-agent': ua,
        origin: PW_ORIGIN,
        referer: `${PW_ORIGIN}/study`,
        cookie: serializeCookieMap(attemptCookies),
        'sec-fetch-site': 'same-origin',
        'sec-fetch-mode': 'cors',
        'sec-fetch-dest': 'empty',
      };

      for (const reason of ['script', 'widget-timeout']) {
        await fetch(`${PW_ORIGIN}/api/verify/diag`, {
          method: 'POST',
          headers: commonHeaders,
          body: JSON.stringify({reason, code: '', host: PW_HOST}),
        });
      }

      return fetch(`${PW_ORIGIN}/api/verify/fallback`, {
        method: 'POST',
        headers: commonHeaders,
        body: JSON.stringify({attempts: 2, reason: 'widget-timeout', host: PW_HOST}),
      });
    };

    try {
      let fallbackRes = await attemptFallback(dvValue);
      if (fallbackRes.status === 429 && existingCookies.get('dv') === dvValue) {
        dvValue = crypto.randomUUID();
        dvCreated = true;
        fallbackRes = await attemptFallback(dvValue);
      }

      const rawVerifyCookie = extractCookieByName(extractSetCookieValues(fallbackRes), 'deltaverse_cf_verify');
      const data = (await fallbackRes.json().catch(() => ({}))) as {
        ok?: boolean;
        minutes?: number;
        retryAfter?: number;
      };

      if (fallbackRes.status === 429) {
        const retrySec = Math.min(60, Math.max(15, Number(data.retryAfter) || 30));
        verifyCooldownUntil = Date.now() + retrySec * 1000;
        saveRuntimeCache();
      }

      if (fallbackRes.ok && data.ok && rawVerifyCookie) {
        const verifyCookieValue = parseCookieValueFromSetHeader(rawVerifyCookie, 'deltaverse_cf_verify');
        if (verifyCookieValue) {
          const minutes = Number(data.minutes) || 20;
          cachedVerifySession = {
            dv: dvValue,
            verifyValue: verifyCookieValue,
            expiresAt: decodeJwtExpiryMs(verifyCookieValue, minutes),
            minutes,
          };
          verifyCooldownUntil = 0;
          saveRuntimeCache();
          return {
            ok: true,
            dvCookieSetHeader: dvCreated ? buildCookieHeaderValue('dv', dvValue, 63072000, isHttps) : null,
            verifyCookieSetHeader: formatSetCookieForProxy(rawVerifyCookie, isHttps),
            verifyCookieValue,
            dvValue,
            minutes,
          };
        }
      }
    } catch {
      // Fallback failed
    }

    return {
      ok: false,
      dvCookieSetHeader: dvCreated ? buildCookieHeaderValue('dv', dvValue, 63072000, isHttps) : null,
      verifyCookieSetHeader: null,
      verifyCookieValue: null,
      dvValue,
      minutes: 20,
    };
  })();

  try {
    return await verifyInFlightPromise;
  } finally {
    verifyInFlightPromise = null;
  }
}

async function ensureGuestSession(
  req: Request,
  existingCookies: Map<string, string>,
  forceNew = false,
): Promise<{
  ok: boolean;
  cookiesToInject: Map<string, string>;
  setCookies: string[];
}> {
  const isHttps = isHttpsRequest(req);
  const cookies = new Map(existingCookies);
  const setCookies: string[] = [];

  if (!forceNew && cachedGuestSession && cachedGuestSession.expiresAt - Date.now() > 60_000) {
    const g = cachedGuestSession;
    cookies.set('dv', g.dv);
    if (g.verifyValue) cookies.set('deltaverse_cf_verify', g.verifyValue);
    cookies.set('accessToken', g.accessToken);
    if (g.refreshToken) cookies.set('refreshToken', g.refreshToken);
    setCookies.push(buildCookieHeaderValue('dv', g.dv, 63072000, isHttps));
    if (g.verifyValue) setCookies.push(buildVerifyCookieHeader(g.verifyValue, 1200, isHttps));
    setCookies.push(buildAuthCookieHeader('accessToken', g.accessToken, 1296000, isHttps));
    if (g.refreshToken) setCookies.push(buildAuthCookieHeader('refreshToken', g.refreshToken, 2592000, isHttps));
    return {ok: true, cookiesToInject: cookies, setCookies};
  }

  if (!cookies.get('deltaverse_cf_verify')) {
    const verify = await acquireFallbackVerifySession(req, cookies, forceNew);
    if (verify.ok && verify.verifyCookieValue && verify.dvValue) {
      cookies.set('dv', verify.dvValue);
      cookies.set('deltaverse_cf_verify', verify.verifyCookieValue);
      if (verify.dvCookieSetHeader) setCookies.push(verify.dvCookieSetHeader);
      if (verify.verifyCookieSetHeader) setCookies.push(verify.verifyCookieSetHeader);
    }
  }

  const runCreateGuest = async (): Promise<GuestSessionCache | null> => {
    const ua = getUpstreamUserAgent(req);
    const attemptCreate = async (attemptCookies: Map<string, string>) => {
      return fetch(`${PW_ORIGIN}/api/guest/create`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'user-agent': ua,
          origin: PW_ORIGIN,
          referer: `${PW_ORIGIN}/guest?redirect=%2Fstudy`,
          cookie: serializeCookieMap(attemptCookies),
          'sec-fetch-site': 'same-origin',
          'sec-fetch-mode': 'cors',
          'sec-fetch-dest': 'empty',
        },
        body: JSON.stringify({userName: 'Guest User'}),
      });
    };

    let gcRes = await attemptCreate(cookies);
    if (gcRes.status === 403) {
      const text = await gcRes.clone().text().catch(() => '');
      if (text.includes('HUMAN_CHECK_REQUIRED') || gcRes.headers.get('x-human-check') === 'required') {
        const refreshed = await acquireFallbackVerifySession(req, cookies, true);
        if (refreshed.ok && refreshed.verifyCookieValue && refreshed.dvValue) {
          cookies.set('dv', refreshed.dvValue);
          cookies.set('deltaverse_cf_verify', refreshed.verifyCookieValue);
          gcRes = await attemptCreate(cookies);
        }
      }
    }

    if (gcRes.ok) {
      const rawCookies = extractSetCookieValues(gcRes);
      const accessRaw = extractCookieByName(rawCookies, 'accessToken');
      const refreshRaw = extractCookieByName(rawCookies, 'refreshToken');
      const accessToken = accessRaw ? parseCookieValueFromSetHeader(accessRaw, 'accessToken') : null;
      const refreshToken = refreshRaw ? parseCookieValueFromSetHeader(refreshRaw, 'refreshToken') : '';
      if (accessToken) {
        const session: GuestSessionCache = {
          dv: cookies.get('dv') || cachedVerifySession?.dv || crypto.randomUUID(),
          verifyValue: cookies.get('deltaverse_cf_verify') || cachedVerifySession?.verifyValue || '',
          accessToken,
          refreshToken: refreshToken || '',
          expiresAt: Math.min(decodeJwtExpiryMs(accessToken, 60 * 12), Date.now() + 6 * 60 * 60 * 1000),
        };
        cachedGuestSession = session;
        saveRuntimeCache();
        return session;
      }
    }
    return null;
  };

  let guest: GuestSessionCache | null = null;
  if (cookies.get('deltaverse_cf_verify')) {
    if (!guestInFlightPromise) {
      guestInFlightPromise = runCreateGuest().finally(() => {
        guestInFlightPromise = null;
      });
    }
    guest = await guestInFlightPromise;
  }

  if (!guest && cachedGuestSession && cachedGuestSession.expiresAt - Date.now() > 60_000) {
    guest = cachedGuestSession;
  }

  if (!guest) {
    return {ok: false, cookiesToInject: cookies, setCookies};
  }

  cookies.set('dv', guest.dv);
  if (guest.verifyValue) cookies.set('deltaverse_cf_verify', guest.verifyValue);
  cookies.set('accessToken', guest.accessToken);
  if (guest.refreshToken) cookies.set('refreshToken', guest.refreshToken);

  setCookies.push(buildCookieHeaderValue('dv', guest.dv, 63072000, isHttps));
  if (guest.verifyValue) setCookies.push(buildVerifyCookieHeader(guest.verifyValue, 1200, isHttps));
  setCookies.push(buildAuthCookieHeader('accessToken', guest.accessToken, 1296000, isHttps));
  if (guest.refreshToken) setCookies.push(buildAuthCookieHeader('refreshToken', guest.refreshToken, 2592000, isHttps));

  return {ok: true, cookiesToInject: cookies, setCookies};
}

let cachedUiAccess: {value: string; expiresAt: number} | null = null;
let uiAccessPromise: Promise<string> | null = null;

async function ensureUiAccessCookie(ua: string, forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedUiAccess && cachedUiAccess.expiresAt - Date.now() > 60_000) {
    return cachedUiAccess.value;
  }
  if (uiAccessPromise) return uiAccessPromise;

  uiAccessPromise = (async () => {
    try {
      const r = await fetch(`${UI_ORIGIN}/study/batches`, {
        headers: {'user-agent': ua, accept: 'text/html'},
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
      });
      const raw = extractCookieByName(extractSetCookieValues(r), 'studymeta_access');
      const val = raw ? parseCookieValueFromSetHeader(raw, 'studymeta_access') : null;
      if (val) {
        const expMs = decodeJwtExpiryMs(val, 60 * 12);
        if (expMs > Date.now() + 60_000) {
          cachedUiAccess = {
            value: val,
            expiresAt: Math.min(expMs, Date.now() + 12 * 60 * 60 * 1000),
          };
          return val;
        }
      }
      cachedUiAccess = null;
    } catch {
      // Non-fatal
    }
    return '';
  })().finally(() => {
    uiAccessPromise = null;
  });

  return uiAccessPromise;
}

const MEDIA_PROXY_SECRET = crypto.randomBytes(32);

async function resolveAndValidatePublicHost(hostname: string): Promise<boolean> {
  const cleanHost = hostname.toLowerCase().replace(/\.$/, '');
  if (!cleanHost) return false;
  if (net.isIP(cleanHost)) {
    return !isPrivateOrReservedIp(cleanHost);
  }
  try {
    const records = await dns.lookup(cleanHost, {all: true, verbatim: true});
    if (!records || records.length === 0) return false;
    return records.every((rec) => !isPrivateOrReservedIp(rec.address));
  } catch {
    return false;
  }
}

function signMediaHmac(encodedUrl: string): string {
  return crypto.createHmac('sha256', MEDIA_PROXY_SECRET).update(encodedUrl).digest('base64url');
}

function verifyMediaHmac(encodedUrl: string, sig: string): boolean {
  if (!encodedUrl || !sig) return false;
  const expected = signMediaHmac(encodedUrl);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signMediaProxyUrl(targetUrl: string, proxyOrigin: string): string {
  const parsed = isAllowedExternalMediaUrl(targetUrl);
  if (!parsed) return targetUrl;
  const encoded = Buffer.from(parsed.toString(), 'utf8').toString('base64url');
  const sig = signMediaHmac(encoded);
  return `${proxyOrigin}${GB_MEDIA_PATH}?u=${encodeURIComponent(encoded)}&sig=${encodeURIComponent(sig)}`;
}

function rewriteHlsPlaylist(
  playlist: string,
  baseUpstreamUrl: string,
  proxyOrigin: string,
  extraAuthParams?: URLSearchParams,
): string {
  let baseParsed: URL | null = null;
  try {
    baseParsed = new URL(baseUpstreamUrl);
  } catch {
    baseParsed = null;
  }

  const rewriteUri = (rawUri: string): string => {
    const trimmed = rawUri.trim();
    if (!trimmed || trimmed.startsWith('#')) return rawUri;
    if (/^(?:data|blob|skd|mailto|javascript):/i.test(trimmed)) return rawUri;
    try {
      const resolved = new URL(trimmed, baseUpstreamUrl);
      if (resolved.origin === proxyOrigin) return resolved.toString();
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return rawUri;

      if (resolved.origin === PW_ORIGIN && resolved.pathname.startsWith('/api/')) {
        return `${proxyOrigin}${resolved.pathname}${resolved.search}`;
      }

      for (const key of HLS_SIGNING_QUERY_KEYS) {
        if (
          baseParsed &&
          resolved.origin === baseParsed.origin &&
          baseParsed.searchParams.has(key) &&
          !resolved.searchParams.has(key)
        ) {
          resolved.searchParams.set(key, baseParsed.searchParams.get(key)!);
        }
        if (extraAuthParams && extraAuthParams.has(key) && !resolved.searchParams.has(key)) {
          resolved.searchParams.set(key, extraAuthParams.get(key)!);
        }
      }
      return signMediaProxyUrl(resolved.toString(), proxyOrigin);
    } catch {
      return rawUri;
    }
  };

  return playlist
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/gi, (_full, uri: string) => `URI="${rewriteUri(uri)}"`);
      }
      return rewriteUri(trimmed);
    })
    .join('\n');
}

function rewriteDashManifest(manifest: string, baseUpstreamUrl: string, proxyOrigin: string): string {
  let out = manifest.replace(/https:\/\/pw\.delta-verse\.xyz/g, proxyOrigin);
  out = out.replace(/<BaseURL>([^<]+)<\/BaseURL>/gi, (_full, rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return `<BaseURL>${rawUrl}</BaseURL>`;
    try {
      const resolved = new URL(trimmed, baseUpstreamUrl);
      if (resolved.origin === proxyOrigin) return `<BaseURL>${resolved.toString()}</BaseURL>`;
      if (resolved.origin === PW_ORIGIN && resolved.pathname.startsWith('/api/')) {
        return `<BaseURL>${proxyOrigin}${resolved.pathname}${resolved.search}</BaseURL>`;
      }
      if (resolved.protocol === 'https:' || resolved.protocol === 'http:') {
        return `<BaseURL>${signMediaProxyUrl(resolved.toString(), proxyOrigin)}</BaseURL>`;
      }
    } catch {
      // Keep original on invalid BaseURL
    }
    return `<BaseURL>${rawUrl}</BaseURL>`;
  });
  return out;
}

function sniffManifestKind(headBytes: string): 'dash' | 'hls' | 'binary' {
  const head = headBytes.replace(/^\uFEFF/, '').trimStart();
  if (head.startsWith('#EXTM3U')) return 'hls';
  if (head.startsWith('<MPD') || (head.startsWith('<?xml') && head.includes('<MPD'))) return 'dash';
  return 'binary';
}

interface ScheduleMeta {
  subjectHex: string;
  urlType: string;
  startTime: string;
  endTime: string;
}

const scheduleMetaCache = new Map<string, {meta: ScheduleMeta; at: number}>();

async function fetchPwWithAutoGuest(
  req: Request,
  pathWithQuery: string,
  cookies: Map<string, string>,
  extraSetCookies: string[],
  init?: {method?: string; body?: ArrayBuffer; headers?: Record<string, string>; timeoutMs?: number},
): Promise<globalThis.Response> {
  if (!cookies.get('accessToken')) {
    const guest = await ensureGuestSession(req, cookies);
    if (guest.ok) {
      guest.cookiesToInject.forEach((v, k) => cookies.set(k, v));
      extraSetCookies.push(...guest.setCookies);
    }
  }

  const doFetch = async (cookieMap: Map<string, string>) => {
    const hdrs = buildUpstreamHeaders(req, PW_ORIGIN, PW_HOST, serializeCookieMap(cookieMap));
    if (init?.headers) {
      Object.assign(hdrs, init.headers);
    }
    return fetch(new URL(pathWithQuery, PW_ORIGIN).toString(), {
      method: init?.method || req.method.toUpperCase(),
      headers: hdrs,
      body: init?.body,
      redirect: 'manual',
      signal: AbortSignal.timeout(init?.timeoutMs ?? 25_000),
    });
  };

  let res = await doFetch(cookies);
  captureUpstreamSessionCookies(res, cookies, pathWithQuery.startsWith('/api/guest/create'));

  if (res.status === 401 || res.status === 403) {
    const text = await res.clone().text().catch(() => '');
    if (res.status === 401 || text.includes('HUMAN_CHECK_REQUIRED') || res.headers.get('x-human-check') === 'required') {
      const refreshed = await ensureGuestSession(req, cookies, true);
      if (refreshed.ok) {
        refreshed.cookiesToInject.forEach((v, k) => cookies.set(k, v));
        extraSetCookies.push(...refreshed.setCookies);
        res = await doFetch(cookies);
      }
    }
  }

  return res;
}

async function resolveScheduleMeta(
  req: Request,
  batchId: string,
  subjectId: string,
  videoId: string,
  cookies: Map<string, string>,
  extraSetCookies: string[],
): Promise<ScheduleMeta> {
  const cacheKey = `${batchId}|${videoId}`;
  const cached = scheduleMetaCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 5 * 60_000) {
    return cached.meta;
  }

  let subjectHex = isHex24(subjectId) && subjectId !== videoId ? subjectId : '';
  let urlType = '';
  let startTime = '';
  let endTime = '';

  try {
    const schedPath = `/api/Schedule?BatchId=${encodeURIComponent(batchId)}&SubjectId=${encodeURIComponent(subjectId || videoId)}&ContentId=${encodeURIComponent(videoId)}`;
    let schedRes = await fetchPwWithAutoGuest(req, schedPath, cookies, extraSetCookies, {
      method: 'GET',
      timeoutMs: 4500,
    });
    if (!schedRes.ok) {
      schedRes = await fetch(`${UI_ORIGIN}${schedPath}`, {
        headers: {'user-agent': DEFAULT_UA, origin: UI_ORIGIN, referer: `${UI_ORIGIN}/study`},
        signal: AbortSignal.timeout(4500),
      });
    }
    if (schedRes.ok) {
      const json = (await schedRes.json().catch(() => null)) as {data?: unknown} | null;
      const raw = json?.data;
      const item = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined;
      if (item) {
        subjectHex =
          extractHex24(item.batchSubjectId) ||
          extractHex24(item.subjectId) ||
          subjectHex;
        urlType = String(item.urlType || '');
        startTime = String(item.startTime || item.classActiveTime || '');
        endTime = String(item.endTime || '');
      }
    }
  } catch {
    // Continue with BatchInfo fallback below if needed
  }

  if (!subjectHex && batchId && subjectId && subjectId !== videoId) {
    try {
      let biRes = await fetchPwWithAutoGuest(
        req,
        `/api/BatchInfo?BatchId=${encodeURIComponent(batchId)}&Type=details`,
        cookies,
        extraSetCookies,
        {method: 'GET', timeoutMs: 4500},
      );
      if (!biRes.ok) {
        biRes = await fetch(`${UI_ORIGIN}/api/BatchInfo?BatchId=${encodeURIComponent(batchId)}&Type=details`, {
          headers: {'user-agent': DEFAULT_UA},
          signal: AbortSignal.timeout(4500),
        });
      }
      if (biRes.ok) {
        const bi = (await biRes.json().catch(() => null)) as {
          data?: {subjects?: Array<Record<string, unknown>>};
        } | null;
        const subs = bi?.data?.subjects || [];
        const matched = subs.find(
          (s) =>
            String(s.slug || '') === subjectId ||
            String(s._id || '') === subjectId ||
            String(s.subjectId || '') === subjectId,
        );
        if (matched) {
          subjectHex = extractHex24(matched.batchSubjectId) || extractHex24(matched._id) || subjectHex;
        }
      }
    } catch {
      // Non-fatal
    }
  }

  const meta: ScheduleMeta = {subjectHex, urlType, startTime, endTime};
  if (subjectHex || urlType) {
    if (scheduleMetaCache.size > 400) scheduleMetaCache.clear();
    scheduleMetaCache.set(cacheKey, {meta, at: Date.now()});
  }
  return meta;
}

function isLiveWindow(meta: ScheduleMeta, referer: string): boolean {
  if (referer.includes('/live')) return true;
  if (meta.urlType === 'awsVideo') return true;
  const startMs = Date.parse(meta.startTime || '');
  const endMs = Date.parse(meta.endTime || '');
  const now = Date.now();
  if (Number.isFinite(startMs) && startMs > 0) {
    if (now >= startMs - 15 * 60_000 && (!Number.isFinite(endMs) || endMs <= 0 || now <= endMs + 45 * 60_000)) {
      return true;
    }
  }
  return false;
}

function rewritePwStreamUrlForProxy(rawUrl: string, proxyOrigin: string): string {
  if (!rawUrl) return rawUrl;
  if (rawUrl.startsWith(PW_ORIGIN)) {
    return `${proxyOrigin}${rawUrl.slice(PW_ORIGIN.length)}`;
  }
  if (rawUrl.startsWith('/api/')) {
    return `${proxyOrigin}${rawUrl}`;
  }
  return rawUrl;
}

function forwardResponseHeaders(
  upstreamRes: globalThis.Response,
  res: Response,
  isHttps: boolean,
  proxyOrigin: string,
  upstreamOrigin: string,
  extraSetCookies: string[] = [],
  forwardUpstreamCookies = true,
): void {
  upstreamRes.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_RESPONSE_HEADERS.has(lower)) return;

    if (lower === 'location') {
      const rewrittenLocation = value.startsWith(upstreamOrigin)
        ? `${proxyOrigin}${value.slice(upstreamOrigin.length)}`
        : value;
      res.setHeader('location', rewrittenLocation);
      return;
    }

    if (lower === 'content-security-policy') {
      const cleaned = rewriteCspHeader(value);
      if (cleaned) res.setHeader('content-security-policy', cleaned);
      return;
    }

    res.setHeader(key, value);
  });

  const upstreamCookies = forwardUpstreamCookies
    ? extractSetCookieValues(upstreamRes).map((c) => formatSetCookieForProxy(c, isHttps))
    : [];
  const allCookies = dedupeSetCookies([...extraSetCookies, ...upstreamCookies]);
  if (allCookies.length > 0) {
    res.setHeader('set-cookie', allCookies);
  }
}

async function startServer() {
  loadRuntimeCache();
  const app = express();
  app.set('trust proxy', true);

  fetchIconAsset().catch(() => {});
  app.use(express.raw({type: '*/*', limit: '25mb'}));

  // Downloadable Cloudflare Pages deployment ZIP
  app.get('/gb-study-cloudflare-pages.zip', (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'public/gb-study-cloudflare-pages.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({success: false, message: 'Cloudflare Pages ZIP package not found'});
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="gb-study-cloudflare-pages.zip"');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.status(200).sendFile(zipPath);
  });

  // Brand icon
  app.get([ICON_LOCAL_PATH, '/gb-icon.png', '/favicon.ico'], async (_req, res) => {
    try {
      const {buffer, contentType} = await fetchIconAsset();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      res.status(200).send(buffer);
    } catch {
      res.redirect(302, ICON_DIRECT_URL);
    }
  });

  // Next.js image optimizer pass-through / icon intercept
  app.get('/_next/image', async (req, res, next) => {
    const imgUrl = String(req.query.url || '');
    if (
      imgUrl.includes('gb-icon.png') ||
      imgUrl.includes('i.ibb.co/Q3g9fGSt') ||
      imgUrl.includes('GB_STUDY_84f9063c')
    ) {
      try {
        const {buffer, contentType} = await fetchIconAsset();
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
        res.status(200).send(buffer);
        return;
      } catch {
        res.redirect(302, ICON_DIRECT_URL);
        return;
      }
    }
    next();
  });

  // Neutralize video-security Turnstile gate cleanly
  app.get('/api/video-security/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.status(200).json({success: true, enabled: false, verified: true, siteKey: ''});
  });

  app.post('/api/video-security/verify', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.status(200).json({success: true, verified: true});
  });

  // Telemetry / beacons no-op
  app.post(['/api/track-anon', '/api/origin-beacon', '/api/verify/diag', '/api/log'], (_req, res) => {
    res.status(204).end();
  });

  // Direct Batches home redirect (skip any landing/guest screen)
  app.get('/', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.redirect(302, '/study/batches');
  });

  // HMAC-signed SSRF-guarded media proxy for HLS & DASH manifests, keys, and video segments
  app.get(GB_MEDIA_PATH, async (req, res) => {
    try {
      const encodedU = typeof req.query.u === 'string' ? req.query.u : '';
      const sig = typeof req.query.sig === 'string' ? req.query.sig : '';
      if (!verifyMediaHmac(encodedU, sig)) {
        res.status(403).json({success: false, message: 'Invalid media signature'});
        return;
      }

      const rawTarget = Buffer.from(encodedU, 'base64url').toString('utf8');
      const targetParsed = isAllowedExternalMediaUrl(rawTarget);
      if (!targetParsed) {
        res.status(400).json({success: false, message: 'Disallowed media URL'});
        return;
      }

      const extraAuthParams = new URLSearchParams();
      for (const [k, v] of Object.entries(req.query)) {
        if (k === 'u' || k === 'sig') continue;
        const val = Array.isArray(v) ? String(v[0] ?? '') : typeof v === 'string' ? v : '';
        if (val) {
          extraAuthParams.set(k, val);
          if (!targetParsed.searchParams.has(k)) {
            targetParsed.searchParams.set(k, val);
          }
        }
      }

      const proxyOrigin = getProxyOrigin(req);
      let currentUrl = targetParsed;
      let upstreamRes: globalThis.Response | null = null;

      for (let hop = 0; hop < 5; hop++) {
        const isPublic = await resolveAndValidatePublicHost(currentUrl.hostname);
        if (!isPublic) {
          res.status(403).json({success: false, message: 'Blocked private media host'});
          return;
        }

        const headers: Record<string, string> = {
          'user-agent': DEFAULT_UA,
          accept: '*/*',
        };
        const rangeHeader = req.get('range');
        if (rangeHeader) headers['range'] = rangeHeader;
        const ifRangeHeader = req.get('if-range');
        if (ifRangeHeader) headers['if-range'] = ifRangeHeader;

        const attemptRes = await fetch(currentUrl.toString(), {
          method: 'GET',
          headers,
          redirect: 'manual',
          signal: AbortSignal.timeout(25_000),
        });

        if (attemptRes.status >= 300 && attemptRes.status < 400) {
          const loc = attemptRes.headers.get('location');
          if (loc) {
            const nextParsed = isAllowedExternalMediaUrl(new URL(loc, currentUrl).toString());
            if (!nextParsed) {
              res.status(403).json({success: false, message: 'Disallowed media redirect target'});
              return;
            }
            for (const [k, v] of extraAuthParams.entries()) {
              if (!nextParsed.searchParams.has(k)) nextParsed.searchParams.set(k, v);
            }
            currentUrl = nextParsed;
            continue;
          }
        }

        upstreamRes = attemptRes;
        break;
      }

      if (!upstreamRes) {
        res.status(502).json({success: false, message: 'Too many media redirects'});
        return;
      }

      for (const h of ['content-type', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
        const val = upstreamRes.headers.get(h);
        if (val) res.setHeader(h, val);
      }

      const buffer = Buffer.from(await upstreamRes.arrayBuffer());
      const manifestKind = sniffManifestKind(buffer.subarray(0, 4096).toString('utf8'));
      if (manifestKind === 'dash') {
        res.setHeader('Content-Type', 'application/dash+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(rewriteDashManifest(buffer.toString('utf8'), currentUrl.toString(), proxyOrigin));
        return;
      }
      if (manifestKind === 'hls') {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(
          rewriteHlsPlaylist(buffer.toString('utf8'), currentUrl.toString(), proxyOrigin, extraAuthParams),
        );
        return;
      }

      res.status(upstreamRes.status).send(buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Media proxy error';
      res.status(502).json({success: false, message});
    }
  });

  // Smart HLS stream endpoint for BOTH Live & Recorded classes (used first by /live and /watch)
  app.get('/api/stream/:videoId/index.m3u8', async (req, res) => {
    try {
      const videoId = String(req.params.videoId || '').trim();
      const batchId = String(req.query.batchId || req.query.batch_id || '').trim();
      const subjectId = String(req.query.subjectId || req.query.subject_id || '').trim();
      if (!videoId || !batchId) {
        res.status(400).json({success: false, message: 'Missing batchId or videoId'});
        return;
      }

      const proxyOrigin = getProxyOrigin(req);
      const isHttps = isHttpsRequest(req);
      const cookies = parseCookieMap(req.headers.cookie || '');
      const extraSetCookies: string[] = [];

      const meta = await resolveScheduleMeta(req, batchId, subjectId, videoId, cookies, extraSetCookies);
      const subHex = meta.subjectHex || (isHex24(subjectId) ? subjectId : '');
      if (!subHex) {
        res.status(404).json({success: false, message: 'Subject ID could not be resolved'});
        return;
      }

      const live = isLiveWindow(meta, req.get('referer') || '');
      const startTimeParam = meta.startTime ? `&startTime=${encodeURIComponent(meta.startTime)}` : '';
      const endTimeParam = meta.endTime ? `&endTime=${encodeURIComponent(meta.endTime)}` : '';

      const queries = live
        ? [
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&Type=awsVideo&live_probe=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?browser=1&marco=1&batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&live=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=samfygros&live=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=vidcloud&live=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=vidcloud`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=samfygros`,
          ]
        : [
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=vidcloud`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=samfygros`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=aryavidya`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=studyratna`,
          ];

      for (const qs of queries) {
        try {
          const r = await fetchPwWithAutoGuest(req, qs, cookies, extraSetCookies, {
            method: 'GET',
            timeoutMs: 12_000,
          });
          if (!r.ok) continue;
          const j = (await r.json().catch(() => null)) as {
            success?: boolean;
            data?: {manifest_url?: string; m3u8_url?: string; hls_url?: string; url?: string};
          } | null;
          if (!j?.success || !j.data) continue;

          const candidate = String(j.data.hls_url || j.data.m3u8_url || j.data.manifest_url || j.data.url || '').trim();
          if (!candidate) continue;
          if (/\.mpd(?:[?#]|$)/i.test(candidate) && !j.data.hls_url && !j.data.m3u8_url) continue;

          const parsedCandidate = new URL(candidate, PW_ORIGIN);
          let playlistRes: globalThis.Response;
          if (parsedCandidate.origin === PW_ORIGIN || parsedCandidate.hostname === PW_HOST) {
            playlistRes = await fetchPwWithAutoGuest(
              req,
              `${parsedCandidate.pathname}${parsedCandidate.search}`,
              cookies,
              extraSetCookies,
              {method: 'GET', timeoutMs: 12_000},
            );
          } else {
            const safeUrl = isAllowedExternalMediaUrl(parsedCandidate.toString());
            if (!safeUrl || !(await resolveAndValidatePublicHost(safeUrl.hostname))) continue;
            playlistRes = await fetch(safeUrl.toString(), {
              headers: {'user-agent': DEFAULT_UA, accept: '*/*'},
              signal: AbortSignal.timeout(12_000),
            });
          }

          if (!playlistRes.ok) continue;
          const playlistText = await playlistRes.text();
          if (!playlistText.trimStart().startsWith('#EXTM3U')) continue;

          if (extraSetCookies.length > 0) {
            res.setHeader('set-cookie', dedupeSetCookies(extraSetCookies));
          }
          res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store, max-age=0');
          res.status(200).send(
            rewriteHlsPlaylist(
              playlistText,
              parsedCandidate.toString(),
              proxyOrigin,
              parsedCandidate.searchParams,
            ),
          );
          return;
        } catch {
          // Try next provider
        }
      }

      if (extraSetCookies.length > 0) {
        res.setHeader('set-cookie', dedupeSetCookies(extraSetCookies));
      }
      void isHttps;
      res.status(404).json({success: false, message: 'HLS stream unavailable; fallback to DASH'});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Stream resolution failed';
      res.status(502).json({success: false, message});
    }
  });

  // Fallback video-url endpoint (ClearKey DASH or HLS via PW) for /watch and /live
  app.get('/api/video-url', async (req, res) => {
    try {
      const batchId = String(req.query.batch_id || req.query.batchId || '').trim();
      const subjectId = String(req.query.subject_id || req.query.subjectId || '').trim();
      const videoId = String(req.query.video_id || req.query.childId || '').trim();
      if (!batchId || !videoId) {
        res.status(400).json({success: false, message: 'Missing batch_id or video_id'});
        return;
      }

      const proxyOrigin = getProxyOrigin(req);
      const cookies = parseCookieMap(req.headers.cookie || '');
      const extraSetCookies: string[] = [];

      const meta = await resolveScheduleMeta(req, batchId, subjectId, videoId, cookies, extraSetCookies);
      const subHex = meta.subjectHex || (isHex24(subjectId) ? subjectId : '');
      if (!subHex) {
        res.status(400).json({success: false, message: 'Unable to resolve subject ID'});
        return;
      }

      const live = isLiveWindow(meta, req.get('referer') || '');
      const startTimeParam = meta.startTime ? `&startTime=${encodeURIComponent(meta.startTime)}` : '';
      const endTimeParam = meta.endTime ? `&endTime=${encodeURIComponent(meta.endTime)}` : '';

      const queries = live
        ? [
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&Type=awsVideo&live_probe=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?browser=1&marco=1&batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&live=1${startTimeParam}${endTimeParam}`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=samfygros&live=1${startTimeParam}${endTimeParam}`,
          ]
        : [
            `/api/get-video-url?browser=1&marco=1&batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}`,
            `/api/get-video-url?browser=1&marco=1&batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&Type=penpencilvdo`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=vidcloud`,
            `/api/get-video-url?batchId=${encodeURIComponent(batchId)}&subjectId=${encodeURIComponent(subHex)}&childId=${encodeURIComponent(videoId)}&provider=samfygros`,
          ];

      for (const qs of queries) {
        try {
          const r = await fetchPwWithAutoGuest(req, qs, cookies, extraSetCookies, {
            method: 'GET',
            timeoutMs: 14_000,
          });
          if (!r.ok) continue;
          const j = (await r.json().catch(() => null)) as {
            success?: boolean;
            data?: {manifest_url?: string; url?: string; signedUrl?: string};
          } | null;
          if (!j?.success || !j.data) continue;
          const rawManifest = String(j.data.manifest_url || j.data.url || '').trim();
          if (!rawManifest) continue;

          if (extraSetCookies.length > 0) {
            res.setHeader('set-cookie', dedupeSetCookies(extraSetCookies));
          }
          res.setHeader('Cache-Control', 'no-store, max-age=0');
          res.status(200).json({
            success: true,
            data: {
              url: rewritePwStreamUrlForProxy(rawManifest, proxyOrigin),
              signedUrl: String(j.data.signedUrl || ''),
              session: {
                signatureExpireAt: Date.now() + 25 * 60_000,
              },
            },
          });
          return;
        } catch {
          // Try next
        }
      }

      res.status(404).json({success: false, message: 'Video stream is currently unavailable'});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Video URL resolution error';
      res.status(502).json({success: false, message});
    }
  });

  // MPD / DASH segment proxy used by /watch Shaka Player
  app.get('/api/play', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
      if (!rawUrl) {
        res.status(400).json({success: false, message: 'Missing url parameter'});
        return;
      }

      const proxyOrigin = getProxyOrigin(req);
      const cookies = parseCookieMap(req.headers.cookie || '');
      const extraSetCookies: string[] = [];

      let targetUrl: URL;
      let isPwStreamProxy = false;
      try {
        targetUrl = new URL(rawUrl, proxyOrigin);
      } catch {
        res.status(400).json({success: false, message: 'Invalid url parameter'});
        return;
      }

      if (
        (targetUrl.origin === proxyOrigin || targetUrl.origin === PW_ORIGIN) &&
        (targetUrl.pathname === '/api/stream-proxy' || targetUrl.pathname.startsWith('/api/stream-side/'))
      ) {
        isPwStreamProxy = true;
      }

      let resolvedInternalMediaUrl: URL | null = null;
      if (!isPwStreamProxy && targetUrl.origin === proxyOrigin && targetUrl.pathname === GB_MEDIA_PATH) {
        const innerU = targetUrl.searchParams.get('u') || '';
        const innerSig = targetUrl.searchParams.get('sig') || '';
        if (!verifyMediaHmac(innerU, innerSig)) {
          res.status(403).json({success: false, message: 'Invalid media signature'});
          return;
        }
        const rawInner = Buffer.from(innerU, 'base64url').toString('utf8');
        const safeInner = isAllowedExternalMediaUrl(rawInner);
        if (!safeInner || !(await resolveAndValidatePublicHost(safeInner.hostname))) {
          res.status(403).json({success: false, message: 'Disallowed target URL'});
          return;
        }
        targetUrl.searchParams.forEach((val, k) => {
          if (k !== 'u' && k !== 'sig' && val && !safeInner.searchParams.has(k)) {
            safeInner.searchParams.set(k, val);
          }
        });
        resolvedInternalMediaUrl = safeInner;
      }

      let upstreamRes: globalThis.Response;
      if (isPwStreamProxy) {
        const extraHeaders: Record<string, string> = {};
        const range = req.get('range');
        if (range) extraHeaders['range'] = range;
        upstreamRes = await fetchPwWithAutoGuest(
          req,
          `${targetUrl.pathname}${targetUrl.search}`,
          cookies,
          extraSetCookies,
          {method: 'GET', headers: extraHeaders, timeoutMs: 25_000},
        );
      } else {
        const safe = resolvedInternalMediaUrl ?? isAllowedExternalMediaUrl(targetUrl.toString());
        if (!safe || (!resolvedInternalMediaUrl && !(await resolveAndValidatePublicHost(safe.hostname)))) {
          res.status(403).json({success: false, message: 'Disallowed target URL'});
          return;
        }
        const headers: Record<string, string> = {'user-agent': DEFAULT_UA, accept: '*/*'};
        const range = req.get('range');
        if (range) headers['range'] = range;
        upstreamRes = await fetch(safe.toString(), {
          method: 'GET',
          headers,
          redirect: 'follow',
          signal: AbortSignal.timeout(25_000),
        });
      }

      if (extraSetCookies.length > 0) {
        res.setHeader('set-cookie', dedupeSetCookies(extraSetCookies));
      }
      for (const h of ['content-type', 'content-range', 'accept-ranges', 'etag', 'last-modified']) {
        const val = upstreamRes.headers.get(h);
        if (val) res.setHeader(h, val);
      }

      const buf = Buffer.from(await upstreamRes.arrayBuffer());
      const manifestKind = sniffManifestKind(buf.subarray(0, 4096).toString('utf8'));
      const manifestUrlForRewrite = resolvedInternalMediaUrl ? resolvedInternalMediaUrl.toString() : targetUrl.toString();
      if (manifestKind === 'dash') {
        res.setHeader('Content-Type', 'application/dash+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(rewriteDashManifest(buf.toString('utf8'), manifestUrlForRewrite, proxyOrigin));
        return;
      }
      if (manifestKind === 'hls') {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(
          rewriteHlsPlaylist(
            buf.toString('utf8'),
            manifestUrlForRewrite,
            proxyOrigin,
            (resolvedInternalMediaUrl ?? targetUrl).searchParams,
          ),
        );
        return;
      }

      res.status(upstreamRes.status).send(buf);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Play proxy error';
      res.status(502).json({success: false, message});
    }
  });

  // Main hybrid reverse proxy:
  // - UI pages, Next.js static chunks/CSS/RSC, and NT data/tests APIs -> https://gbstudynexttopper.vercel.app
  // - PW media/DRM/test-engine APIs (and automatic fallback for PW batch APIs) -> https://pw.delta-verse.xyz
  app.all('*', async (req, res) => {
    try {
      const method = req.method.toUpperCase();
      const hasBody = !['GET', 'HEAD'].includes(method) && Buffer.isBuffer(req.body) && req.body.length > 0;
      const bodyPayload = hasBody
        ? (req.body.buffer.slice(req.body.byteOffset, req.body.byteOffset + req.body.byteLength) as ArrayBuffer)
        : undefined;
      const isHttps = isHttpsRequest(req);
      const proxyOrigin = getProxyOrigin(req);

      const cookies = parseCookieMap(req.headers.cookie || '');
      const extraSetCookies: string[] = [];

      const usePwDirect = shouldRouteApiToPwDirect(req.path);
      const primaryOrigin = usePwDirect ? PW_ORIGIN : UI_ORIGIN;

      const targetUrl = new URL(req.originalUrl, primaryOrigin);
      if (targetUrl.origin !== primaryOrigin) {
        res.status(400).send('Invalid target path');
        return;
      }
      targetUrl.searchParams.delete('gbv');

      // Merge flagship page-1 batches from UI_ORIGIN with full live 22000+ catalog from PW_ORIGIN
      if (req.path === '/api/AllBatches' && method === 'GET' && (!req.query.page || String(req.query.page) === '1')) {
        const [pwResult, uiResult] = await Promise.allSettled([
          fetchPwWithAutoGuest(req, `${targetUrl.pathname}${targetUrl.search}`, cookies, extraSetCookies, {
            method: 'GET',
            timeoutMs: 25_000,
          }),
          fetch(`${UI_ORIGIN}/api/AllBatches?page=1`, {
            headers: {'user-agent': DEFAULT_UA, origin: UI_ORIGIN, referer: `${UI_ORIGIN}/study/batches`},
            signal: AbortSignal.timeout(6000),
          }),
        ]);

        const pwRes = pwResult.status === 'fulfilled' && pwResult.value.ok ? pwResult.value : null;
        const uiRes = uiResult.status === 'fulfilled' && uiResult.value.ok ? uiResult.value : null;
        const pwJson = pwRes
          ? ((await pwRes.json().catch(() => null)) as Record<string, unknown> | null)
          : null;
        const uiJson = uiRes
          ? ((await uiRes.json().catch(() => null)) as Record<string, unknown> | null)
          : null;

        if (pwJson || uiJson) {
          const uiList = Array.isArray(uiJson?.batches)
            ? uiJson.batches
            : Array.isArray(uiJson?.data)
              ? uiJson.data
              : [];
          const pwList = Array.isArray(pwJson?.data)
            ? pwJson.data
            : Array.isArray(pwJson?.batches)
              ? pwJson.batches
              : [];
          const seen = new Set<string>();
          const merged: unknown[] = [];
          for (const rawItem of [...uiList, ...pwList]) {
            if (!rawItem || typeof rawItem !== 'object') continue;
            const rec = rawItem as Record<string, unknown>;
            const bid = String(rec.batchId || rec._id || rec.id || '');
            const oid = String(rec._id || rec.id || rec.batchId || '');
            if (!bid || seen.has(bid) || (oid && seen.has(oid))) continue;
            seen.add(bid);
            if (oid) seen.add(oid);
            merged.push(rawItem);
          }

          const totalCount =
            typeof pwJson?.totalItems === 'number'
              ? pwJson.totalItems
              : typeof pwJson?.total === 'number'
                ? pwJson.total
                : typeof uiJson?.total === 'number'
                  ? uiJson.total
                  : merged.length;
          const totalPages =
            typeof pwJson?.totalPages === 'number'
              ? pwJson.totalPages
              : typeof uiJson?.totalPages === 'number'
                ? uiJson.totalPages
                : 1;

          if (extraSetCookies.length > 0) {
            res.setHeader('set-cookie', dedupeSetCookies(extraSetCookies));
          }
          res.setHeader('Cache-Control', 'no-store, max-age=0');
          res.status(200).json({
            success: true,
            batches: merged,
            data: merged,
            currentPage: 1,
            totalPages,
            totalItems: totalCount,
            total: totalCount,
          });
          return;
        }
      }

      let fellBackToPw = false;
      let fellBackToUi = false;

      let upstreamRes: globalThis.Response;
      if (usePwDirect) {
        upstreamRes = await fetchPwWithAutoGuest(
          req,
          `${targetUrl.pathname}${targetUrl.search}`,
          cookies,
          extraSetCookies,
          {method, body: bodyPayload, timeoutMs: 25_000},
        );

        if (!upstreamRes.ok && shouldFallbackPwToUi(req.path)) {
          const uiTarget = new URL(req.originalUrl, UI_ORIGIN);
          uiTarget.searchParams.delete('gbv');
          const hdrs = buildUpstreamHeaders(req, UI_ORIGIN, UI_HOST);
          const uiRes = await fetch(uiTarget.toString(), {
            method,
            headers: hdrs,
            body: bodyPayload,
            redirect: 'manual',
            signal: AbortSignal.timeout(20_000),
          });
          if (uiRes.ok) {
            upstreamRes = uiRes;
            fellBackToUi = true;
          }
        }
      } else {
        const uiCookies = new Map(cookies);
        if (!req.path.startsWith('/_next/')) {
          const existingUiToken = uiCookies.get('studymeta_access');
          if (existingUiToken && decodeJwtExpiryMs(existingUiToken, 60 * 12) <= Date.now() + 60_000) {
            uiCookies.delete('studymeta_access');
          }
          if (!uiCookies.get('studymeta_access')) {
            const uiToken = await ensureUiAccessCookie(getUpstreamUserAgent(req));
            if (uiToken) uiCookies.set('studymeta_access', uiToken);
          }
        }
        const hdrs = buildUpstreamHeaders(req, UI_ORIGIN, UI_HOST, serializeCookieMap(uiCookies));
        if (req.path.endsWith('.js') || req.path.endsWith('.mjs') || !req.path.includes('.')) {
          delete hdrs['if-none-match'];
          delete hdrs['if-modified-since'];
        }
        upstreamRes = await fetch(targetUrl.toString(), {
          method,
          headers: hdrs,
          body: bodyPayload,
          redirect: 'manual',
          signal: AbortSignal.timeout(25_000),
        });

        // If upstream UI redirected (e.g. 307 /study/batches due to missing/expired studymeta_access), refresh cookie and retry once
        if (upstreamRes.status === 307 && !req.path.startsWith('/_next/')) {
          const hadUiToken = uiCookies.has('studymeta_access');
          const refreshedToken = await ensureUiAccessCookie(getUpstreamUserAgent(req), true);
          if (refreshedToken || hadUiToken) {
            if (refreshedToken) {
              uiCookies.set('studymeta_access', refreshedToken);
            } else {
              uiCookies.delete('studymeta_access');
            }
            const retryHdrs = buildUpstreamHeaders(req, UI_ORIGIN, UI_HOST, serializeCookieMap(uiCookies));
            if (req.path.endsWith('.js') || req.path.endsWith('.mjs') || !req.path.includes('.')) {
              delete retryHdrs['if-none-match'];
              delete retryHdrs['if-modified-since'];
            }
            upstreamRes = await fetch(targetUrl.toString(), {
              method,
              headers: retryHdrs,
              body: bodyPayload,
              redirect: 'manual',
              signal: AbortSignal.timeout(25_000),
            });
          }
        }

        // Fallback seamlessly to pw.delta-verse.xyz if a PW data endpoint fails or /pdf-viewer is requested
        if (
          (upstreamRes.status === 403 || upstreamRes.status === 404 || upstreamRes.status >= 500) &&
          (shouldFallbackApiToPw(req.path) || req.path === '/pdf-viewer' || req.path.startsWith('/pdf-viewer/'))
        ) {
          const pwRes = await fetchPwWithAutoGuest(
            req,
            `${targetUrl.pathname}${targetUrl.search}`,
            cookies,
            extraSetCookies,
            {method, body: bodyPayload, timeoutMs: 25_000},
          );
          if (pwRes.ok || upstreamRes.status === 404 || upstreamRes.status === 403) {
            upstreamRes = pwRes;
            fellBackToPw = true;
          }
        }
      }

      const effectiveOrigin = (usePwDirect && !fellBackToUi) || fellBackToPw ? PW_ORIGIN : UI_ORIGIN;
      forwardResponseHeaders(
        upstreamRes,
        res,
        isHttps,
        proxyOrigin,
        effectiveOrigin,
        extraSetCookies,
        true,
      );

      if (
        method === 'GET' &&
        !usePwDirect &&
        !fellBackToPw &&
        isFallbackUiPath(req.path) &&
        ((upstreamRes.status >= 300 && upstreamRes.status < 400) || upstreamRes.status >= 400)
      ) {
        const searchIdx = req.originalUrl.indexOf('?');
        const searchStr = searchIdx >= 0 ? req.originalUrl.slice(searchIdx) : '';
        res.removeHeader('location');
        res.removeHeader('etag');
        res.removeHeader('last-modified');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(200).send(renderFallbackPageHtml(req.path, searchStr, cachedUiCssPaths));
        return;
      }

      if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
        res.status(upstreamRes.status).end();
        return;
      }

      const contentType = (upstreamRes.headers.get('content-type') || '').toLowerCase();
      const isHtml = contentType.includes('text/html');
      const isRsc = contentType.includes('text/x-component') || req.query._rsc !== undefined || req.headers.rsc === '1';
      const isJs = contentType.includes('javascript') || req.path.endsWith('.js') || req.path.endsWith('.mjs');
      const isJson = contentType.includes('application/json');

      if (isHtml || isRsc) {
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.removeHeader('etag');
        res.removeHeader('last-modified');
        const text = await upstreamRes.text();
        if (isHtml && !isRsc) extractAndCacheCssPaths(text);
        res.status(upstreamRes.status).send(rewriteNtHtmlOrRsc(text, proxyOrigin, isHtml && !isRsc, req.path));
        return;
      }

      if (isJs) {
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.removeHeader('etag');
        res.removeHeader('last-modified');
        const text = await upstreamRes.text();
        res.status(upstreamRes.status).send(rewriteNtJsChunk(text, proxyOrigin, req.path));
        return;
      }

      if (isJson) {
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        const text = await upstreamRes.text();
        if (
          req.path === '/api/player-notes' &&
          method === 'GET' &&
          upstreamRes.status >= 500 &&
          text.includes('Cast to ObjectId failed')
        ) {
          res.status(200).json({success: true, data: []});
          return;
        }
        res.status(upstreamRes.status).send(rewriteNtJsonResponse(req.path, text, proxyOrigin));
        return;
      }

      const rawStreamInnerUrl =
        req.path === '/api/stream-proxy' && typeof req.query.url === 'string' ? req.query.url.trim() : '';
      let manifestBaseUrl = targetUrl.toString();
      let manifestExtraParams: URLSearchParams | undefined;
      if (rawStreamInnerUrl) {
        try {
          const parsedInner = new URL(rawStreamInnerUrl);
          manifestBaseUrl = parsedInner.toString();
          manifestExtraParams = parsedInner.searchParams;
        } catch {
          // Keep targetUrl
        }
      }

      const buffer = Buffer.from(await upstreamRes.arrayBuffer());
      const manifestKind = sniffManifestKind(buffer.subarray(0, 4096).toString('utf8'));
      if (manifestKind === 'hls') {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(
          rewriteHlsPlaylist(buffer.toString('utf8'), manifestBaseUrl, proxyOrigin, manifestExtraParams),
        );
        return;
      }
      if (manifestKind === 'dash') {
        res.setHeader('Content-Type', 'application/dash+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, max-age=0');
        res.status(upstreamRes.status).send(rewriteDashManifest(buffer.toString('utf8'), manifestBaseUrl, proxyOrigin));
        return;
      }
      res.status(upstreamRes.status).send(buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Proxy error';
      res.status(502).json({success: false, message});
    }
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`${BRAND_NAME} 1:1 hybrid proxy listening on http://0.0.0.0:${port}`);
  });
}

startServer();
