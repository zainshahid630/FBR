// src/app/dashboard/settings/page.tsx
import React from 'react';
import DashboardShell from '@/components/DashboardShell';
// import CompanySettingsForm from '@/components/CompanySettingsForm';
import { redirect } from 'next/navigation';
import { getUserFromRequest } from '@/lib/auth';
import { getPool } from '@/lib/db';
import CompanySettingsForm from '@/components/CompanySettingsForm';
import UserDashboard from '@/components/UserDashboard';
import ThemePicker from '@/components/ThemePicker';

export default async function SettingsPage() {
  const user = await getUserFromRequest();

  if (!user) {
    // redirect('/login');
  }

  const companyId = (user as any).company_id ?? (user as any).companyId ?? null;
  if (!companyId && !(user.role === 'Admin' || user.role === 'admin')) {
    // Admin without company may need to select company; for now, redirect
    // redirect('/dashboard');
  }

  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT id, company_id, address, ntn, gst, phone, image_base64, fbr_token, whitelist_ips, created_at, updated_at , name , business_name
     FROM company_settings WHERE company_id = ? LIMIT 1`,
    [companyId]
  );

  const row = (rows as any[])[0] ?? null;
  const parsed = row ? { ...row, whitelist_ips: row.whitelist_ips ? JSON.parse(row.whitelist_ips) : [] } : null;

  return (
    <UserDashboard>
      <div className=" mx-auto">
        <h1 className="text-2xl font-semibold mb-4">Company Settings</h1>
        <p className="text-sm text-gray-600 mb-6">
          Update company information — address, NTN, GST, phone, FBR token and whitelist IPs.
        </p>
  <ThemePicker />
        {/* Pass initial settings as prop to client */}
        {/* @ts-ignore server -> client prop serialization */}
        <CompanySettingsForm initialData={parsed} />
      </div>
    </UserDashboard>
  );
}
