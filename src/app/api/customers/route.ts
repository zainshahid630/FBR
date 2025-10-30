// src/app/api/customers/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

type Body = {
  name: string;
  business_name?: string;
  ntn?: string;
  phone?: string;
  whatsapp?: string;
  gst?: string;
  address?: string;
};

function isAllowed(role: any) {
  return ['Admin','admin','company_admin','company_Admin','Company_Admin','Company_Admin'].includes(role);
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(100, Number(url.searchParams.get('limit') || 10));
    const q = (url.searchParams.get('q') || '').trim();
    const offset = (page - 1) * limit;

    // Scope to company unless admin passes ?companyId=
    const companyFilter = url.searchParams.get('companyId');
    const companyId = companyFilter && (user.role === 'Admin' || user.role === 'admin') ? Number(companyFilter) : (user.company_id ?? null);

    const where: string[] = [];
    const params: any[] = [];

    if (companyId) {
      where.push('company_id = ?'); params.push(Number(companyId));
    }

    if (q) {
      where.push('(name LIKE ? OR business_name LIKE ? OR phone LIKE ? OR whatsapp LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const pool = getPool();
    const dataPromise = pool.execute(
      `SELECT id, name, business_name, ntn, phone, whatsapp, gst, address, company_id, created_at
       FROM customers
       ${whereSql}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`,
      params.concat([limit, offset])
    );
    const countPromise = pool.execute(`SELECT COUNT(*) as total FROM customers ${whereSql}`, params);

    const [[rows], [countRows]] = (await Promise.all([dataPromise, countPromise])) as any;
    const total = Number((countRows as any)[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({ customers: rows, pagination: { total, page, limit, totalPages } });
  } catch (err) {
    console.error('GET /api/customers error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = (await req.json()) as Body;
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ message: 'Name is required' }, { status: 400 });
    }

    const pool = getPool();
    const companyId = Number(user.company_id ?? null) || null;

    const [res] = await pool.execute(
      `INSERT INTO customers (company_id, name, business_name, ntn, phone, whatsapp, gst, address, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId,
        body.name.trim(),
        body.business_name ?? null,
        body.ntn ?? null,
        body.phone ?? null,
        body.whatsapp ?? null,
        body.gst ?? null,
        body.address ?? null,
        Number(user.sub ?? user.id ?? null),
      ]
    );

    const insertId = (res as any).insertId;
    return NextResponse.json({ message: 'Customer created', customerId: insertId }, { status: 201 });
  } catch (err) {
    console.error('POST /api/customers error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
