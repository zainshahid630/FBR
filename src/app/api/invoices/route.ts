// src/app/api/invoices/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

type InvoiceItem = {
  product_id?: number;
  name: string;
  quantity: number;
  unit_price: number;
};

type Body = {
  customer_id: number;
  date_created: string;
  type: 'Sale' | 'Credit' | 'Debit';
  po_number?: string;
  gst_percent?: number;
  extra_tax?: number;
  hs_code?: string;
  uom?: string;
  invoice_no?: string;
  items: InvoiceItem[];
};


export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(100, Number(url.searchParams.get('limit') || 10));
    const q = (url.searchParams.get('q') || '').trim();
    const offset = (page - 1) * limit;

    const companyFilter = url.searchParams.get('companyId');
    const companyId =
      companyFilter && (user.role === 'Admin' || user.role === 'admin')
        ? Number(companyFilter)
        : user.company_id ?? null;

    // NEW optional filters: treat '1' as filter ON, '0' or missing as "don't filter"
    const verifiedParam = url.searchParams.get('Verified'); // '1' or '0' or null
    const deletedParam = url.searchParams.get('Deleted'); // '1' or '0' or null
    const fbrSubmittedParam = url.searchParams.get('Fbr_Submitted'); // '1' or '0' or null
    const paid = url.searchParams.get('paid'); // '1' or '0' or null




    const where: string[] = [];
    const params: any[] = [];

    // Company restriction
    if (companyId) {
      where.push('i.company_id = ?');
      params.push(Number(companyId));
    }

    // Search filter
    if (q) {
      where.push('(c.name LIKE ? OR i.invoice_number LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like);
    }

    // Status filtering policy:
    // - '1' means add the filter (is_verified = 1, etc.)
    // - '0' or null means "don't filter by this field"
    // If all three are '0' or all are null/absent, no status filters will be applied (show all).

    // Add filters only when param === '1'
    console.log(url, 'url')
    if (verifiedParam === '1') {
      where.push('i.is_verified = ?');
      params.push(1);
    }

    if (deletedParam === '1') {
      where.push('i.is_deleted = ?');
      params.push(1);
    }

    if (fbrSubmittedParam === '1') {
      where.push('i.is_fbr_submitted = ?');
      params.push(1);
    }

    if (paid === '1') {
      where.push('i.payment_paid = ?');
      params.push(1);
    }



    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const pool = getPool();

    // Fetch paginated data
    const dataPromise = pool.execute(
      `SELECT i.*, c.name as customer_name
       FROM invoices i
       JOIN customers c ON c.id = i.customer_id
       ${whereSql}
       ORDER BY i.id DESC
       LIMIT ? OFFSET ?`,
      params.concat([limit, offset])
    );

    // Fetch total count
    const countPromise = pool.execute(
      `SELECT COUNT(*) as total
       FROM invoices i
       JOIN customers c ON c.id = i.customer_id
       ${whereSql}`,
      params
    );

    const [[rows], [countRows]] = (await Promise.all([dataPromise, countPromise])) as any;
    const total = Number(countRows?.[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      invoices: rows,
      pagination: { total, page, limit, totalPages },
    });
  } catch (err) {
    console.error('GET /api/invoices error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}




export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest();
    if (!user || !user.companyId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as any;
    if (!body.items?.length) {
      return NextResponse.json({ message: 'Invoice items are required' }, { status: 400 });
    }

    const pool = getPool();
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      let customerId = body.customer_id;
      console.log(customerId, 'customerId');

      // If customer_id is "0" or invalid, create new customer
      if (!customerId || customerId === "0") {
        // If NTN provided, check for existing customer with same NTN within the same company
        const buyerNtn = body.buyerNtnCnic ?? null;
        if (buyerNtn) {
          const [found] = await conn.execute(
            'SELECT id FROM customers WHERE company_id = ? AND ntn = ? LIMIT 1',
            [user.companyId, buyerNtn]
          );
          // `found` is an array of rows
          if ((found as any).length > 0) {
            // Rollback and release before returning
            await conn.rollback();
            conn.release();
            return NextResponse.json(
              { message: `Customer with NTN ${buyerNtn} already exists` },
              { status: 409 }
            );
          }
        }

        // Insert new customer (safe to proceed)
        try {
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
        } catch (custErr: any) {
          // Handle DB duplicate key just in case unique constraint exists at DB level
          await conn.rollback();
          conn.release();

          if (custErr && custErr.code === 'ER_DUP_ENTRY') {
            return NextResponse.json(
              { message: `Customer with NTN ${body.buyerNtnCnic} already exists (db)` },
              { status: 409 }
            );
          }

          console.error('Error inserting customer:', custErr);
          return NextResponse.json({ message: 'Error inserting customer', error: custErr?.message ?? custErr }, { status: 500 });
        }
      }

      // Auto-generate invoice number (keeps your existing logic)
      let invoiceNo = body.invoice_no?.trim();
      if (!invoiceNo) {
        const [[lastInvoice]] = (await conn.execute(
          'SELECT invoice_no FROM invoices WHERE company_id=? ORDER BY id DESC LIMIT 1',
          [user.companyId]
        )) as any;

        if (lastInvoice?.invoice_no) {
          const num = parseInt(lastInvoice.invoice_no.replace(/\D/g, '')) + 1;
          invoiceNo = 'INV' + num.toString().padStart(5, '0');
        } else {
          invoiceNo = 'INV00001';
        }
      }

      // Prevent duplicate invoice number
      const [[exists]] = (await conn.execute(
        'SELECT id FROM invoices WHERE company_id=? AND invoice_no=? LIMIT 1',
        [user.companyId, invoiceNo]
      )) as any;

      if (exists) {
        await conn.rollback();
        conn.release();
        return NextResponse.json({ message: 'Invoice No already exists' }, { status: 409 });
      }

      // Insert invoice
      const [res] = await conn.execute(
        `INSERT INTO invoices
    (company_id, customer_id, invoice_no, date_created, type, po_number, gst_percent, extra_tax,
     created_by, scenarioId)
   VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [
          user.companyId,
          customerId,
          invoiceNo,
          body.date_created || new Date(),
          'Sale',
          body.po_number || null,
          body.gst_percent ?? 0,
          body.extra_tax ?? 0,
          user.id,
          body.scenarioId ?? null
        ]
      );

      console.log('Invoice inserted with ID:', (res as any).insertId);

      const invoiceId = (res as any).insertId;

      // Insert items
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

      return NextResponse.json({ message: 'Invoice created', invoiceId, customerId }, { status: 201 });
    } catch (err) {
      await conn.rollback();
      conn.release();
      console.error(err);
      return NextResponse.json({ message: 'Database error', error: (err as any)?.message ?? err }, { status: 500 });
    }
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: 'Server error', error: (err as any)?.message ?? err }, { status: 500 });
  }
}
