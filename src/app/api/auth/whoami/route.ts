// src/app/api/auth/whoami/route.ts
import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getUserFromRequest();

    if (!user) {
      return NextResponse.json({ user: null, loggedIn: false });
    }

    return NextResponse.json({ user, loggedIn: true });
  } catch (err) {
    console.error('whoami error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
