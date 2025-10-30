// src/app/api/dashboard/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  let conn: any;

  try {
    const user = await getUserFromRequest();
    if (!user || !user.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized: User or company ID missing' },
        { status: 401 }
      );
    }

    const pool = getPool();
    conn = await pool.getConnection();

    const companyId = user.companyId;

    // Total Invoices, Paid, Unpaid, Revenue
    const [[totalInvoices]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM invoices WHERE company_id = ? AND is_deleted = 0`,
      [companyId]
    );
    const [[paidInvoices]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM invoices WHERE company_id = ? AND is_deleted = 0 AND payment_paid = 1`,
      [companyId]
    );
    const [[unpaidInvoices]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM invoices WHERE company_id = ? AND is_deleted = 0 AND payment_paid = 0`,
      [companyId]
    );
    const [[totalRevenue]]: any = await conn.query(
      `SELECT COALESCE(SUM(payment_paid), 0) as total FROM invoices WHERE company_id = ? AND is_deleted = 0`,
      [companyId]
    );

    // Customers
    const [[totalCustomers]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM customers WHERE company_id = ?`,
      [companyId]
    );

    // Products Low Stock
    const [[lowStock]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM products WHERE company_id = ? AND stock < 10`,
      [companyId]
    );

    // Total Inventory Value
    const [[inventoryValue]]: any = await conn.query(
      `SELECT COALESCE(SUM(stock * rate), 0) as total FROM products WHERE company_id = ?`,
      [companyId]
    );

    // FBR Submitted
    const [[fbrSubmitted]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM invoices WHERE company_id = ? AND is_deleted = 0 AND is_fbr_submitted = 1`,
      [companyId]
    );

    // Verified
    const [[verified]]: any = await conn.query(
      `SELECT COUNT(*) as count FROM invoices WHERE company_id = ? AND is_deleted = 0 AND is_verified = 1`,
      [companyId]
    );

    // Monthly Sales (last 12 months)
    const [monthlySales]: any = await conn.query(
      `SELECT 
         DATE_FORMAT(date_created, '%Y-%m') as month,
         COALESCE(SUM(payment_paid), 0) as revenue
       FROM invoices 
       WHERE company_id = ? AND is_deleted = 0 AND date_created >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
       GROUP BY DATE_FORMAT(date_created, '%Y-%m')
       ORDER BY month`,
      [companyId]
    );

    // Top 5 Customers
    const [topCustomers]: any = await conn.query(
      `SELECT 
         c.name,
         COUNT(i.id) as invoice_count,
         COALESCE(SUM(i.payment_paid), 0) as total_paid
       FROM customers c
         LEFT JOIN invoices i ON c.id = i.customer_id AND i.company_id = ? AND i.is_deleted = 0
       WHERE c.company_id = ?
       GROUP BY c.id, c.name
       ORDER BY total_paid DESC
       LIMIT 5`,
      [companyId, companyId]
    );

    // Top 5 Products
    const [topProducts]: any = await conn.query(
      `SELECT 
         p.name,
         SUM(ii.quantity * ii.unit_price) as total_sales
       FROM products p
         INNER JOIN invoice_items ii ON p.id = ii.product_id
         INNER JOIN invoices i ON ii.invoice_id = i.id AND i.company_id = ? AND i.is_deleted = 0
       WHERE p.company_id = ?
       GROUP BY p.id, p.name
       ORDER BY total_sales DESC
       LIMIT 5`,
      [companyId, companyId]
    );

    // Payment Status for Pie
    const [paymentStatus]: any = await conn.query(
      `SELECT 
         CASE payment_paid WHEN 1 THEN 'Paid' ELSE 'Unpaid' END as status,
         COUNT(*) as count
       FROM invoices 
       WHERE company_id = ? AND is_deleted = 0
       GROUP BY payment_paid`,
      [companyId]
    );

    // FBR & Verified for Bar
    const [statusBar]: any = await conn.query(
      `SELECT 
         'FBR Submitted' as label, COUNT(*) as value
       FROM invoices WHERE company_id = ? AND is_deleted = 0 AND is_fbr_submitted = 1
       UNION ALL
       SELECT 
         'Verified' as label, COUNT(*) as value
       FROM invoices WHERE company_id = ? AND is_deleted = 0 AND is_verified = 1`,
      [companyId, companyId]
    );

    conn.release();

    return NextResponse.json({
      stats: {
        totalInvoices: totalInvoices.count || 0,
        paidInvoices: paidInvoices.count || 0,
        unpaidInvoices: unpaidInvoices.count || 0,
        totalRevenue: parseFloat(totalRevenue.total || 0),
        totalCustomers: totalCustomers.count || 0,
        lowStock: lowStock.count || 0,
        inventoryValue: parseFloat(inventoryValue.total || 0),
        fbrSubmitted: fbrSubmitted.count || 0,
        verified: verified.count || 0,
      },
      charts: {
        monthlySales,
        topCustomers: topCustomers.map((c: any) => ({ name: c.name, value: parseFloat(c.total_paid) })),
        topProducts: topProducts.map((p: any) => ({ name: p.name, value: parseFloat(p.total_sales) })),
        paymentStatus,
        statusBar,
      },
    });
  } catch (err) {
    if (conn) conn.release();
    console.error('Dashboard stats error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}