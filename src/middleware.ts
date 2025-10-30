// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Environment cookie name fallback (same as used in your login/logout routes)
const COOKIE_NAME = process.env.COOKIE_NAME || 'app_token';

// List of public paths that should NOT require auth
const PUBLIC_PATHS = [
  '/login',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/refresh', // if you create a refresh endpoint
  '/dashboard',   
  '/settings',             // <- allow dashboard root
  '/dashboard/companies',   // <- or allow this specific route
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
];

function isPublicPath(pathname: string) {
  if (PUBLIC_PATHS.some((p) => pathname === p)) return true;
  if (pathname.startsWith('/_next')) return true;
  if (pathname.startsWith('/api/public')) return true; // allow any public API prefix you use
  if (pathname.startsWith('/public')) return true;
  // static files (images, css etc)
  if (/\.(.*)$/.test(pathname)) return true;
  return false;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths immediately
  if (isPublicPath(pathname)) return NextResponse.next();

  // Read cookie (edge-safe)
  const token = req.cookies.get(COOKIE_NAME)?.value ?? null;

  // If no token found, redirect to /login
  if (!token) {
    const loginUrl = new URL('/login', req.url);
    // Optionally add redirect back after login:
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Token exists — allow request. Strong verification happens on server side.
  return NextResponse.next();
}

/**
 * Apply middleware to all routes except static api that we allowed above.
 * If you want to restrict it only to specific routes, change matcher.
 */
export const config = {
  // run middleware for all routes
  matcher: '/:path*',
};
