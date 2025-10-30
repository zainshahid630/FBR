'use client';

import React, { useEffect, useState } from 'react';
import { redirect } from 'next/navigation';
import DashboardShell from '@/components/DashboardShell';
import UserDashboard from '@/components/UserDashboard';
import DashboardStats from '@/components/DashboardStats';
import {
  MonthlySalesChart,
  PaymentStatusPie,
  TopCustomersBar,
  StatusBarChart,
  TopProductsBar,
} from '@/components/ChartComponents';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/whoami'); // ✅ Adjust if you have a user API
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          window.location.href = '/login?from=/dashboard';
        }
      } catch (err) {
        console.error('Auth check failed:', err);
        window.location.href = '/login?from=/dashboard';
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  if (loading) return <div className="p-6">Loading...</div>;
  if (!user) return <div className="p-6 text-red-500">Unauthorized Access</div>;

  if (user.role === 'Admin') {
    return (
      <DashboardShell>
        <ClientDashboard title="Admin Dashboard" subtitle="System-wide overview." />
      </DashboardShell>
    );
  }

  if (user.role === 'Company_Admin') {
    return (
      <UserDashboard>
        <ClientDashboard title="Company Dashboard" subtitle="Your company overview." />
      </UserDashboard>
    );
  }

  return <div className="p-6 text-red-500">Unauthorized Access</div>;
}

function ClientDashboard({ title, subtitle }: { title: string; subtitle: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch('/api/dashboard/stats');
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) return <div className="p-6">Loading dashboard...</div>;
  if (!data) return <div className="p-6 text-red-500">Failed to load dashboard data.</div>;

  return (
    <div className="space-y-8 p-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-gray-900">{title}</h2>
        <p className="text-gray-600 mt-2">{subtitle}</p>
      </div>

      <DashboardStats stats={data.stats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-xl font-semibold mb-4">Monthly Sales</h3>
          <MonthlySalesChart data={data.charts.monthlySales} />
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-xl font-semibold mb-4">Invoices Paid vs Unpaid</h3>
          <PaymentStatusPie data={data.charts.paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-xl font-semibold mb-4">Top 5 Customers</h3>
          <TopCustomersBar data={data.charts.topCustomers} />
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-xl font-semibold mb-4">FBR & Verified Status</h3>
          <StatusBarChart data={data.charts.statusBar} />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">Top 5 Products</h3>
        <TopProductsBar data={data.charts.topProducts} />
      </div>
    </div>
  );
}
