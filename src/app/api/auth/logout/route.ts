// src/app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { serialize } from 'cookie';

const COOKIE_NAME = process.env.COOKIE_NAME || 'app_token';

export async function POST(req: NextRequest) {
  const cookie = serialize(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  });

  const res = NextResponse.json({ message: 'Logged out' }, { status: 200 });
  res.headers.set('Set-Cookie', cookie);
  return res;
}
