// src/lib/auth.ts
import jwt from 'jsonwebtoken';
import { cookies, headers } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'change_me';
const COOKIE_NAME = process.env.COOKIE_NAME || 'app_token';

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';').map((p) => p.trim());
  for (const part of parts) {
    if (part.startsWith(name + '=')) {
      const val = part.substring(name.length + 1);
      try { return decodeURIComponent(val); } catch { return val; }
    }
  }
  return null;
}

/**
 * Async token reader that tries:
 * 1) await cookies() API
 * 2) fallback to await headers().get('cookie') parse
 */
export async function getTokenFromCookies(): Promise<string | null> {
  // Try cookies() API first
  try {
    const cookieStore = await cookies(); // <- IMPORTANT: await
    // Some runtimes provide .get, some don't — check defensively
    if (cookieStore && typeof (cookieStore as any).get === 'function') {
      const c = (cookieStore as any).get(COOKIE_NAME);
      if (c?.value) return c.value;
    } else if (cookieStore) {
      // Sometimes cookieStore behaves like an iterable map
      try {
        // @ts-ignore
        for (const [k, v] of cookieStore) {
          if (k === COOKIE_NAME) return v?.value ?? v;
        }
      } catch (e) {
        // ignore and fallback
      }
    }
  } catch (e) {
    // ignore and fallback to headers
  }

  // Fallback to raw cookie header
  try {
    const hdrs = await headers(); // <- IMPORTANT: await
    const cookieHeader = hdrs.get ? hdrs.get('cookie') : null;
    return parseCookieHeader(cookieHeader, COOKIE_NAME);
  } catch (e) {
    console.error('getTokenFromCookies fallback error', e);
    return null;
  }
}

export function verifyToken(token?: string | null) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return payload as Record<string, any>;
  } catch (err: any) {
    console.error('JWT verify error:', err?.name, err?.message);
    return null;
  }
}

/**
 * Use inside server components or route handlers.
 * NOTE: this is async now — call with `await getUserFromRequest()`.
 */
export async function getUserFromRequest() {
  const token = await getTokenFromCookies();
  if (!token) {
    console.debug('getUserFromRequest: no token found');
    return null;
  }

  const payload = verifyToken(token);
  if (!payload) {
    console.debug('getUserFromRequest: token invalid or expired');
    return null;
  }
  return payload;
}
