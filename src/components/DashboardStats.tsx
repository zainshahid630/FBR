// src/components/DashboardStats.tsx
'use client';

import { useEffect, useState } from 'react';

interface Stat {
  label: string;
  value: number | string;
  color?: string;
}

interface StatsProps {
  stats: any;
}

export default function DashboardStats({ stats }: StatsProps) {
  const statCards: Stat[] = [
    { label: 'Total Invoices', value: (stats?.totalInvoices ?? 0).toLocaleString(), color: 'bg-blue-500' },
    { label: 'Total Revenue', value: `$${(stats?.totalRevenue ?? 0).toLocaleString()}`, color: 'bg-green-500' },
    { label: 'Paid Invoices', value: (stats?.paidInvoices ?? 0).toLocaleString(), color: 'bg-emerald-500' },
    { label: 'Customers', value: (stats?.totalCustomers ?? 0).toLocaleString(), color: 'bg-purple-500' },
    { label: 'Low Stock', value: (stats?.lowStock ?? 0).toLocaleString(), color: 'bg-orange-500' },
    { label: 'Inventory Value', value: `$${(stats?.inventoryValue ?? 0).toLocaleString()}`, color: 'bg-indigo-500' },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {statCards.map((stat, index) => (
        <div
          key={index}
          className={`bg-white p-6 rounded-xl shadow-sm border border-gray-200 ${
            stat.color ? 'ring-1 ring-offset-1 ring-' + stat.color.replace('bg-', '') : ''
          }`}
        >
          <dt className="text-sm font-medium text-gray-500 mb-1">{stat.label}</dt>
          <dd className="text-2xl font-semibold text-gray-900">{stat.value}</dd>
        </div>
      ))}
    </div>
  );
}