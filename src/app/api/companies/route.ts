// src/app/api/companies/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

type Body = {
  email: string;
  password: string;
  companyName: string;
  subscriptionAmount: number | string;
  subscriptionType: 'Monthly' | 'Yearly' | 'One Time';
  dateCreation?: string;
};

function isAdminRole(role: any) {
  return role === 'Admin' || role === 'admin';
}

/**
 * GET /api/companies?page=1&limit=10
 * - Paginated list (uses offset pagination by default)
 * - Optional keyset: ?afterId=123 (recommended for large tables)
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    console.debug('GET /api/companies - user:', user);

    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '10')));
    const offset = (page - 1) * limit;
    const afterId = url.searchParams.get('afterId'); // optional keyset

    const pool = getPool();

    if (afterId) {
      // Keyset pagination — faster for large tables
      const [rows] = await pool.execute(
        `SELECT id, name, contact_email, subscription_type, subscription_amount, created_at
         FROM companies
         WHERE id < ?
         ORDER BY id DESC
         LIMIT ?`,
        [Number(afterId), limit]
      );

      return NextResponse.json({
        companies: rows,
        pagination: {
          mode: 'keyset',
          limit,
          nextAfterId: (rows as any[])[rows.length - 1]?.id ?? null,
        },
      });
    }

    // Parallelize data + count queries
    const dataPromise = pool.execute(
      `SELECT id, name, contact_email, subscription_type, subscription_amount, created_at
       FROM companies
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const countPromise = pool.execute(`SELECT COUNT(*) as total FROM companies`);

    const [[companiesRows], [countRows]] = (await Promise.all([dataPromise, countPromise])) as any;

    const total = Number((countRows as any)[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      companies: companiesRows,
      pagination: { total, page, limit, totalPages },
    });
  } catch (err) {
    console.error('GET /api/companies error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

/**
 * POST /api/companies
 * - Admin-only
 * - Transaction: insert company + create company admin user
 */
export async function POST(req: NextRequest) {
  let conn: any = null;
  try {
    const user = await getUserFromRequest();
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as Body;
    if (!body.email || !body.password || !body.companyName || !body.subscriptionType) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    if (!['Monthly', 'Yearly', 'One Time'].includes(body.subscriptionType)) {
      return NextResponse.json({ message: 'Invalid subscription type' }, { status: 400 });
    }

    const subscriptionAmount = Number(body.subscriptionAmount ?? 0);
    if (Number.isNaN(subscriptionAmount) || subscriptionAmount < 0) {
      return NextResponse.json({ message: 'Invalid subscription amount' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [companyRes] = await conn.execute(
      `INSERT INTO companies (name, contact_email, subscription_type, subscription_amount, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        body.companyName,
        body.email,
        body.subscriptionType,
        subscriptionAmount,
        body.dateCreation ? new Date(body.dateCreation) : new Date(),
        Number(user.sub) || null,
      ]
    );

    // mysql2 ResultSetHeader holds insertId
    const insertId = (companyRes as any).insertId;

    await conn.execute(
      `INSERT INTO users (email, password_hash, full_name, role, company_id)
       VALUES (?, ?, ?, ?, ?)`,
      [body.email, passwordHash, `${body.companyName} Admin`, 'company_admin', insertId]
    );

    await conn.commit();
    return NextResponse.json({ message: 'Company created', companyId: insertId }, { status: 201 });
  } catch (txErr: any) {
    console.error('POST /api/companies transaction error:', txErr);
    if (conn) {
      try {
        await conn.rollback();
      } catch (e) {
        console.error('Rollback failed:', e);
      }
    }

    // Duplicate entry (email) handling
    if (txErr?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ message: 'Email already exists' }, { status: 409 });
    }

    return NextResponse.json({ message: 'Database error' }, { status: 500 });
  } finally {
    if (conn) {
      try {
        // release connection back to pool (do not end the pool)
        await conn.release();
      } catch (e) {
        // some mysql2 versions - release is sync; ignore errors
      }
    }
  }
}
