import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

// Helper: Generate invoice number like INV-2025-58492
function generateInvoiceNo() {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `INV-${year}-${randomNum}`;
}

export async function GET() {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    let invoiceNo;
    let exists = true;
    let attemptCount = 0;

    // Keep generating until a unique invoice number is found
    while (exists && attemptCount < 10) {
      attemptCount++;
      invoiceNo = generateInvoiceNo();

      const [rows] = await conn.execute(
        'SELECT id FROM invoices WHERE invoice_no = ? LIMIT 1',
        [invoiceNo]
      );

      if (rows.length === 0) {
        exists = false;
      }
    }

    if (exists) {
      // Failsafe in case random collision happens more than 10 times
      throw new Error('Failed to generate a unique invoice number after 10 attempts');
    }

    return NextResponse.json({
      invoice_no: invoiceNo,
      unique: true,
    });
  } catch (error) {
    console.error('Error generating invoice number:', error);
    return NextResponse.json(
      { message: 'Error generating unique invoice number', error: error.message },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
