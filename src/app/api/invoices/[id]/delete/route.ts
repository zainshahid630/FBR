// src/app/api/invoices/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  let conn: any;

  try {
    const user = await getUserFromRequest();
    if (!user || !user.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized: User or company ID missing' },
        { status: 401 }
      );
    }

    // ✅ Await params because Next.js passes it as a Promise
    const { id } = await context.params;
    const invoiceId = Number(id);
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: 'Invalid invoice ID' }, { status: 400 });
    }

    const pool = getPool();
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // Step 1: Check current verification status
    const [rows]: any = await conn.query(
      `SELECT is_deleted FROM invoices WHERE id = ? AND company_id = ?`,
      [invoiceId, user.companyId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      conn.release();
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const currentStatus = rows[0].is_deleted === 1;
    const newStatus = currentStatus ? 0 : 1;

    // Step 2: Toggle the Verified status
    await conn.query(
      `UPDATE invoices SET is_deleted = ?  , is_verified = ? WHERE id = ? AND company_id = ?`,
      [newStatus,false ,invoiceId, user.companyId]
    );

    await conn.commit();
    conn.release();

    return NextResponse.json(
      {
        message: `Invoice ${newStatus ? 'verified' : 'unverified'} successfully`,
        invoiceId,
        is_deleted: !!newStatus,
      },
      { status: 200 }
    );
  } catch (err) {
    if (conn) {
      await conn.rollback();
      conn.release();
    }
    console.error('POST /api/invoices/[id] error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
