// src/app/dashboard/customers/[id]/page.tsx
import React from 'react';
import DashboardShell from '@/components/DashboardShell';
import CustomerForm from '@/components/CustomerForm';
import { getUserFromRequest } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { redirect } from 'next/navigation';
import UserDashboard from '@/components/UserDashboard';

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
    const user = await getUserFromRequest();
    // if (!user) redirect('/login');
  
    // Await params to resolve if it's a Promise
    const resolvedParams = await params;
    const id = Number(resolvedParams.id);
    // if (!id || isNaN(id)) redirect('/dashboard/customers');
  
    const pool = getPool();
    const [rows] = await pool.execute('SELECT id, name, business_name, ntn, phone, whatsapp, gst, address, company_id FROM customers WHERE id = ? LIMIT 1', [id]);
    const row = (rows as any[])[0] ?? null;
    // if (!row) redirect('/dashboard/customers');
  
    // if (user.company_id && Number(row.company_id) !== Number(user.company_id)) {
    //   redirect('/dashboard');
    // }
  
    return (
      <UserDashboard>
        <div className=" mx-auto">
          <h1 className="text-2xl font-semibold mb-4">Edit Customer</h1>
          {/* @ts-ignore server->client */}
          <CustomerForm initial={row} />
        </div>
      </UserDashboard>
    );
  }
