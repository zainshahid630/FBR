import { getUserFromRequest } from '@/lib/auth';
import { redirect } from 'next/navigation';
import DashboardShell from '@/components/DashboardShell';
import ClientLogger from '@/components/ClientLogger';
import React from 'react';
import CompanyForm from '@/components/CompanyForm';

export default async function CompaniesPage() {
  const user = await getUserFromRequest();

//   if (!user) redirect('/login');
//   if (user.role !== 'Admin') redirect('/dashboard');

  return (
    <DashboardShell >
      <h1 className="text-2xl font-semibold mb-4">Companies</h1>
      <p className="text-gray-600 mb-4">Only admins can create and manage companies here.</p>
      <CompanyForm />


      {/* ✅ Logs user info in browser console */}
      <ClientLogger user={user} />
    </DashboardShell>
  );
}
