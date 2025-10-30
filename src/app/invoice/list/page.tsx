import React from 'react';
import DashboardShell from '@/components/DashboardShell';
// import InvoicesTable from '@/components/InvoicesTable';
import { getUserFromRequest } from '@/lib/auth';
import { redirect } from 'next/navigation';
import InvoicesList from '@/components/InvoicesList';
import UserDashboard from '@/components/UserDashboard';

export default async function InvoiceListPage() {
  const user = await getUserFromRequest();
//   if(!user) redirect('/login');

  return (
   
      <UserDashboard>
      <div className="mx-auto space-y-6">
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <InvoicesList />
      </div>
    </UserDashboard>
  );
}
