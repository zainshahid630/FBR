import React from 'react';
import DashboardShell from '@/components/DashboardShell';
// import InvoicesTable from '@/components/InvoicesTable';
import { getUserFromRequest } from '@/lib/auth';
import { redirect } from 'next/navigation';
import InvoicesList from '@/components/InvoicesList';
import UserDashboard from '@/components/UserDashboard';

export default async function FbrSubmittedInvoiceList() {
  const user = await getUserFromRequest();
//   if(!user) redirect('/login');

  return (
    <UserDashboard>
      <div className=" mx-auto">
        <h1 className="text-2xl font-semibold mb-4">fbr-submitted Invoices</h1>
        <InvoicesList fbrsubmitted={true} />
      </div>
    </UserDashboard>
  );
}
