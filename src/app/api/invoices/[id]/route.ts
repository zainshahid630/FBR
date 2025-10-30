import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

interface Body {
  customer_id?: number;
  invoice_no?: string;
  date_created?: string | Date;
  type?: string;
  po_number?: string;
  gst_percent?: number;
  extra_tax?: number;
  hs_code?: string;
  uom?: string;
  items?: Array<{
    product_id?: number;
    name?: string;
    quantity?: number;
    unit_price?: number;
  }>;
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest();
    if (!user || !user.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Unwrap params to get invoice ID
    const params = await context.params;
    const invoiceId = Number(params.id);
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: 'Invalid invoice ID' }, { status: 400 });
    }

    const body = (await req.json()) as any;

    if (!body.items?.length) {
      return NextResponse.json({ error: 'Invoice items are required' }, { status: 400 });
    }

    const pool = getPool();
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      // Check if invoice exists and belongs to user's company
      const [[invoice]] = (await conn.execute(
        'SELECT * FROM invoices WHERE id = ? AND company_id = ? LIMIT 1',
        [invoiceId, user.companyId]
      )) as any;

      if (!invoice) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ error: 'Invoice not found or unauthorized' }, { status: 404 });
      }

      // Handle customer: create if customer_id missing or "0"
      let customerId = body.customer_id;
      if (!customerId || customerId === "0") {
        const [customerRes] = await conn.execute(
          `INSERT INTO customers
            (company_id, name, business_name, ntn, phone, whatsapp, gst, address, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            user.companyId,
            body.buyerBusinessName ?? body.buyerName ?? "Unnamed Customer",
            body.buyerBusinessName ?? null,
            body.buyerNtnCnic ?? null,
            body.phone ?? null,
            body.whatsapp ?? null,
            body.gst ?? null,
            body.buyerAddress ?? null,
            user.id
          ]
        );
        customerId = (customerRes as any).insertId;
      }

      // Handle invoice_no: validate uniqueness if provided
      let invoiceNo = body.invoice_no?.trim();
      if (!invoiceNo) {
        invoiceNo = invoice.invoice_no; // fallback to existing
      } else {
        const [[exists]] = (await conn.execute(
          'SELECT id FROM invoices WHERE company_id=? AND invoice_no=? AND id != ? LIMIT 1',
          [user.companyId, invoiceNo, invoiceId]
        )) as any;

        if (exists) {
          await conn.rollback();
          conn.release();
          return NextResponse.json({ error: 'Invoice No already exists' }, { status: 409 });
        }
      }

      // Update invoice
      await conn.execute(
        `UPDATE invoices
         SET customer_id = ?, invoice_no = ?, date_created = ?, type = ?, po_number = ?, 
             gst_percent = ?, extra_tax = ?, scenarioId = ?
         WHERE id = ? AND company_id = ?`,
        [
          customerId,
          invoiceNo,
          body.date_created || new Date(),
          body.type || 'Sale',
          body.po_number || null,
          body.gst_percent || 0,
          body.extra_tax || 0,
          body.scenarioId ?? null,
          invoiceId,
          user.companyId
        ]
      );

      // Delete existing items
      await conn.execute('DELETE FROM invoice_items WHERE invoice_id = ?', [invoiceId]);

      // Insert updated items
      for (const item of body.items) {
        await conn.execute(
          `INSERT INTO invoice_items
            (invoice_id, product_id, name, quantity, unit_price,
             hsCode, productDescription, rate, taxRate, totalValues, valueSalesExcludingST, salesTaxApplicable,
             salesTaxWithheldAtSource, saleType, fixedNotifiedValueOrRetailPrice, extraTax, furtherTax, sroScheduleNo, fedPayable, discount)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            invoiceId,
            item.product_id ?? null,
            item.name ?? item.productDescription ?? null,
            item.quantity ?? 0,
            item.rate ?? 0,
            item.hsCode ?? null,
            item.productDescription ?? null,
            item.rate ?? 0,
            item.taxRate ?? 0,
            item.totalValues ?? 0,
            item.valueSalesExcludingST ?? 0,
            item.salesTaxApplicable ?? 0,
            item.salesTaxWithheldAtSource ?? 0,
            item.saleType ?? null,
            item.fixedNotifiedValueOrRetailPrice ?? 0,
            item.extraTax ?? 0,
            item.furtherTax ?? 0,
            item.sroScheduleNo ?? null,
            item.fedPayable ?? 0,
            item.discount ?? 0
          ]
        );
      }

      await conn.commit();
      conn.release();

      return NextResponse.json({ message: 'Invoice updated', invoiceId, customerId }, { status: 200 });
    } catch (err) {
      await conn.rollback();
      conn.release();
      console.error('PUT /api/invoices/[id] error', err);
      return NextResponse.json({ error: 'Database error', details: err }, { status: 500 });
    }
  } catch (err) {
    console.error('PUT /api/invoices/[id] error', err);
    return NextResponse.json({ error: 'Server error', details: err }, { status: 500 });
  }
}


export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Unwrap params using await
    const params = await context.params;
    const invoiceId = Number(params.id);

    // Validate invoiceId
    if (isNaN(invoiceId)) {
      return NextResponse.json({ error: 'Invalid invoice ID' }, { status: 400 });
    }

    // Validate user.company_id
    if (!user.companyId) {
      return NextResponse.json({ error: 'User company ID not found' }, { status: 400 });
    }

    const pool = getPool();

    const invoicePromise = pool.execute(
      `SELECT * FROM invoices WHERE id = ? AND company_id = ? LIMIT 1`,
      [invoiceId, user.companyId]
    );
    const itemsPromise = pool.execute(
      `SELECT * FROM invoice_items WHERE invoice_id = ?`,
      [invoiceId]
    );

    const [[rows], [items]] = (await Promise.all([invoicePromise, itemsPromise])) as any;
    const invoice = rows[0]; // Extract the first (and only) invoice row

    // Check if invoice exists
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({ invoice, items });
  } catch (err) {
    console.error('GET /api/invoices/[id] error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}