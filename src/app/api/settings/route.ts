// src/app/api/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

type Body = {
  address?: string;
  ntn?: string;
  gst?: string;
  phone?: string;
  image_base64?: string | null; // optional, base64 string (data:image/png;base64,...)
  fbr_token?: string;
  whitelist_ips?: string[] | string | null; // array or comma string
  name?:string;
  business_name?:string;
};

function normalizeIps(x: any): string | null {
  if (!x) return null;
  if (Array.isArray(x)) return JSON.stringify(x);
  if (typeof x === 'string') {
    try {
      // if stringified JSON
      const parsed = JSON.parse(x);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {}
    // otherwise expect comma separated
    const arr = x.split(',').map((s: string) => s.trim()).filter(Boolean);
    return JSON.stringify(arr);
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    // user.company_id should exist for company users
    const companyId = (user as any).company_id ?? (user as any).companyId ?? null;
    if (!companyId && !(user.role === 'Admin' || user.role === 'admin')) {
      return NextResponse.json({ message: 'No company associated' }, { status: 400 });
    }

    // Admin without company can pass ?companyId=123 to view other companies (optional)
    const url = new URL(req.url);
    const qCompany = url.searchParams.get('companyId');
    const targetCompanyId = qCompany && (user.role === 'Admin' || user.role === 'admin') ? Number(qCompany) : Number(companyId);

    const pool = getPool();
    const [rows] = await pool.execute( 
      `SELECT id, company_id, address, ntn, gst, phone, image_base64, fbr_token, whitelist_ips, created_at, updated_at , name ,business_name
       FROM company_settings WHERE company_id = ? LIMIT 1`,
      [targetCompanyId]
    );

    const row = (rows as any[])[0] ?? null;
    let parsed = null;
    if (row) {
      // parse whitelist_ips JSON if present
      parsed = {
        ...row,
        whitelist_ips: row.whitelist_ips ? JSON.parse(row.whitelist_ips) : [],
      };
    }
    return NextResponse.json({ settings: parsed }, { status: 200 });
  } catch (err) {
    console.error('GET /api/settings error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const companyId = (user as any).company_id ?? (user as any).companyId ?? null;
    if (!companyId && !(user.role === 'Admin' || user.role === 'Company_Admin')) {
      return NextResponse.json({ message: 'No company associated' }, { status: 400 });
    }

    const body = (await req.json()) as Body;

    console.log(body, 'body');

    // Allow admin to specify target company via body.companyId
    const targetCompanyId = (body as any).companyId && (user.role === 'Admin' || user.role === 'Company_Admin')
      ? Number((body as any).companyId)
      : Number(companyId);

    if (!targetCompanyId) {
      return NextResponse.json({ message: 'Missing company id' }, { status: 400 });
    }

    // Normalize whitelist_ips to JSON string
    const whitelist = normalizeIps(body.whitelist_ips);

    const pool = getPool();

    // Use INSERT ... ON DUPLICATE KEY UPDATE (company_id is UNIQUE)
    const [res] = await pool.execute(
      `INSERT INTO company_settings (company_id, address, ntn, gst, phone, image_base64, fbr_token, whitelist_ips, name, business_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         address = VALUES(address),
         ntn = VALUES(ntn),
         gst = VALUES(gst),
         phone = VALUES(phone),
         image_base64 = VALUES(image_base64),
         fbr_token = VALUES(fbr_token),
         whitelist_ips = VALUES(whitelist_ips),
         name = VALUES(name),
         business_name = VALUES(business_name),
         updated_at = CURRENT_TIMESTAMP`,
      [
        targetCompanyId,
        body.address ?? null,
        body.ntn ?? null,
        body.gst ?? null,
        body.phone ?? null,
        body.image_base64 ?? null,
        body.fbr_token ?? null,
        whitelist,
        body.name ?? null, // Ensure null if not provided
        body.business_name ?? null, // Corrected typo from business_name to business_name
      ]
    );

    // Return the new/updated row
    const [rows] = await pool.execute(
      `SELECT id, company_id, address, ntn, gst, phone, image_base64, fbr_token, whitelist_ips, created_at, updated_at, name, business_name
       FROM company_settings WHERE company_id = ? LIMIT 1`,
      [targetCompanyId]
    );

    const row = (rows as any[])[0] ?? null;
    const parsed = row ? { ...row, whitelist_ips: row.whitelist_ips ? JSON.parse(row.whitelist_ips) : [] } : null;

    return NextResponse.json({ settings: parsed }, { status: 200 });
  } catch (err) {
    console.error('POST /api/settings error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}