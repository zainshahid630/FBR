import React from 'react';
import DashboardShell from '@/components/DashboardShell';
import CreateInvoiceForm from '@/components/CreateInvoiceForm';
import { getUserFromRequest } from '@/lib/auth';
import { redirect } from 'next/navigation';
import UserDashboard from '@/components/UserDashboard';

export default async function CreateInvoicePage() {
  const user = await getUserFromRequest();
//   if(!user) redirect('/login');

  return (
    <UserDashboard>
      <div className=" mx-auto">
        <h1 className="text-2xl font-semibold mb-4">Create Invoice</h1>
        {/* @ts-ignore server -> client */}
        <CreateInvoiceForm />
      </div>
    </UserDashboard>
  );
}
