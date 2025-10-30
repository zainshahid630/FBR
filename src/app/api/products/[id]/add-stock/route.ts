// src/app/api/products/[id]/add-stock/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

type Body = {
  amount: number;      // positive integer
  note?: string | null;
};
// addStockId
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
const params = await context.params;
  const productId = Number(params.id);
  console.log( params,'productId')
  if (!productId) return NextResponse.json({ message: 'Invalid product id' }, { status: 400 });

  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const body = (await req.json()) as Body;
    const amount = Number(body.amount ?? 0);
    if (!Number.isFinite(amount) || amount === 0) {
      return NextResponse.json({ message: 'Invalid amount' }, { status: 400 });
    }

    // only allow company users/admins (optionally check product belongs to user's company)
    const pool = getPool();
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // Ensure product belongs to same company (if user has company_id)
      if (user.company_id) {
        const [pRows] = await conn.execute('SELECT company_id FROM products WHERE id = ? LIMIT 1', [productId]);
        const p = (pRows as any)[0];
        if (!p) {
          await conn.rollback(); conn.release();
          return NextResponse.json({ message: 'Product not found' }, { status: 404 });
        }
        if (Number(p.company_id) !== Number(user.company_id)) {
          await conn.rollback(); conn.release();
          return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
        }
      }

      // Update product stock
      await conn.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [amount, productId]);

      // Insert stock history
      await conn.execute(
        `INSERT INTO stock_history (product_id, company_id, change_amount, note, created_by)
         VALUES (?, ?, ?, ?, ?)`,
        [productId, user.company_id ?? null, amount, body.note ?? null, user.sub ?? user.id ?? null]
      );

      await conn.commit();
      conn.release();
      return NextResponse.json({ message: 'Stock added' }, { status: 200 });
    } catch (txErr) {
      await conn.rollback();
      conn.release();
      console.error('Add stock tx error', txErr);
      return NextResponse.json({ message: 'Database error' }, { status: 500 });
    }
  } catch (err) {
    console.error('POST add-stock error', err);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
