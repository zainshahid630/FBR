// src/app/api/customers/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';



export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Unwrap params using await
    const params = await context.params;
    const id = Number(params.id);
    if (isNaN(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, name, business_name, ntn, phone, whatsapp, gst, address, company_id, created_at, updated_at 
       FROM customers 
       WHERE id = ? LIMIT 1`,
      [id]
    );

    const row = (rows as any[])[0] ?? null;
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // If user has a company, ensure they can only read their own company customers
    if (user.company_id && Number(row.company_id) !== Number(user.company_id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ customer: row }, { status: 200 });
  } catch (err) {
    console.error('GET /api/customers/[id] error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string }}) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const id = Number(params.id);
    if (!id) return NextResponse.json({ message: 'Invalid id' }, { status: 400 });

    const body = (await req.json()) as Partial<{
      name: string; business_name?:string; ntn?:string; phone?:string; whatsapp?:string; gst?:string; address?:string;
    }>;

    if (body.name !== undefined && (!body.name || !body.name.trim())) {
      return NextResponse.json({ message: 'Name is required' }, { status: 400 });
    }

    // fetch existing row
    const pool = getPool();
    const [rows] = await pool.execute('SELECT company_id FROM customers WHERE id = ? LIMIT 1', [id]);
    const existing = (rows as any[])[0];
    if (!existing) return NextResponse.json({ message: 'Not found' }, { status: 404 });

    if (user.company_id && Number(existing.company_id) !== Number(user.company_id)) {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    // Build update query dynamically
    const fields: string[] = [];
    const params: any[] = [];
    const allowed = ['name','business_name','ntn','phone','whatsapp','gst','address'] as const;
    for (const k of allowed) {
      if ((body as any)[k] !== undefined) {
        fields.push(`${k} = ?`);
        params.push((body as any)[k] ?? null);
      }
    }

    if (fields.length === 0) {
      return NextResponse.json({ message: 'No fields to update' }, { status: 400 });
    }

    params.push(id);
    await pool.execute(`UPDATE customers SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, params);

    const [updatedRows] = await pool.execute('SELECT id, name, business_name, ntn, phone, whatsapp, gst, address, company_id, created_at, updated_at FROM customers WHERE id = ? LIMIT 1', [id]);
    return NextResponse.json({ customer: (updatedRows as any[])[0] }, { status: 200 });
  } catch (err) {
    console.error('PUT customer error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
