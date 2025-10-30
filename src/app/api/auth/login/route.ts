// src/app/api/auth/login/route.ts
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { getPool } from '@/lib/db';

const COOKIE_NAME = process.env.COOKIE_NAME || 'app_token';
const JWT_SECRET = process.env.JWT_SECRET || 'change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ? Number(process.env.JWT_EXPIRES_IN) : 60 * 60 * 24 * 7; // seconds

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = (body?.email || '').toString().trim();
    const password = (body?.password || '').toString();

    if (!email || !password) {
      return NextResponse.json({ message: 'Missing credentials' }, { status: 400 });
    }

    const pool = getPool();

    // Fetch user by email
    const [rows] = await pool.execute(
      `SELECT id, email, password_hash, full_name, role  , company_id FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    const userRow = (rows as any[])[0];
    if (!userRow) {
      // avoid revealing whether email exists — generic message
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    // Verify password
    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }


    console.log( userRow,'userRow' )
    // Build minimal payload
    const payload = {
      sub: String(userRow.id),
      id: userRow.id,
      email: userRow.email,
      role: userRow.role || 'user',

      companyId:userRow.company_id
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // Return response and set cookie
    const res = NextResponse.json(
      { success: true, user: { id: userRow.id, email: userRow.email, full_name: userRow.full_name, role: userRow.role ,       companyId:userRow.company_id} },
      { status: 200 }
    );

    res.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: JWT_EXPIRES_IN,
    });

    return res;
  } catch (err) {
    console.error('Login error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
