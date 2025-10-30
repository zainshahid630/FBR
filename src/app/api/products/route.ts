// src/app/api/products/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import bcrypt from 'bcrypt'; // not used here but keep if standard

type Body = {
  name: string;
  skuId?: string | null;
  stock?: number;
  rate: number;
  warrantyMonths: number;
};

function isAdminOrCompanyAdmin(role: any) {
  return role === 'Admin' || role === 'admin' || role === 'company_admin' || role === 'Company_Admin';
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(100, Number(url.searchParams.get('limit') || 10));
    const offset = (page - 1) * limit;

    // filters
    const lowStock = url.searchParams.get('lowStock') === 'true';
    const addedFrom = url.searchParams.get('addedFrom'); // ISO date
    const addedTo = url.searchParams.get('addedTo');
    const rateMin = url.searchParams.get('rateMin');
    const rateMax = url.searchParams.get('rateMax');
    const companyFilter = url.searchParams.get('companyId'); // admins can pass companyId

    // Build query parts
    const where: string[] = [];
    const params: any[] = [];

    // scope to company by default (unless Admin passed companyId)
    const companyId = companyFilter && (user.role === 'Admin' || user.role === 'admin') ? Number(companyFilter) : (user.company_id ?? null);
    if (companyId) {
      where.push('company_id = ?'); params.push(Number(companyId));
    }

    if (lowStock) {
      // low stock threshold default e.g., <=5 or pass threshold param later
      where.push('stock <= ?'); params.push(Number(url.searchParams.get('lowStockThreshold') || 5));
    }

    if (rateMin) { where.push('rate >= ?'); params.push(Number(rateMin)); }
    if (rateMax) { where.push('rate <= ?'); params.push(Number(rateMax)); }

    if (addedFrom) { where.push('created_at >= ?'); params.push(new Date(addedFrom)); }
    if (addedTo) { where.push('created_at <= ?'); params.push(new Date(addedTo)); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    // total and data in parallel
    const pool = getPool();

    const dataQuery = `
      SELECT id, company_id, name, sku_id AS skuId, stock, rate, warranty_months AS warrantyMonths, created_at
      FROM products
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?`;

    const countQuery = `SELECT COUNT(*) as total FROM products ${whereSql}`;

    // push limit/offset at end of data params
    const dataParams = params.concat([limit, offset]);

    const [dataRes, countRes] = await Promise.all([
      pool.execute(dataQuery, dataParams),
      pool.execute(countQuery, params),
    ]);

    const rows = (dataRes as any)[0];
    const total = Number(((countRes as any)[0] as any)[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({ products: rows, pagination: { total, page, limit, totalPages } });
  } catch (err) {
    console.error('GET /api/products error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user || !isAdminOrCompanyAdmin(user.role)) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as Body;
    if (!body.name || body.rate === undefined) {
      return NextResponse.json({ message: 'Missing name or rate' }, { status: 400 });
    }

    const pool = getPool();
    const companyId = Number(user.company_id ?? null) || null;

    const [res] = await pool.execute(
      `INSERT INTO products (company_id, name, sku_id, stock, rate, warranty_months, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [companyId, body.name, body.skuId ?? null, Number(body.stock ?? 0), Number(body.rate), Number(body.warrantyMonths ?? 0), Number(user.sub ?? user.id ?? null)]
    );

    const insertId = (res as any).insertId;
    return NextResponse.json({ message: 'Product created', productId: insertId }, { status: 201 });
  } catch (err) {
    console.error('POST /api/products error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
