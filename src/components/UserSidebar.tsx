// src/components/DashboardSidebar.tsx
'use client';
import React, { useState } from 'react';
import {
  Home,
  Package,
  ShoppingCart,
  Users,
  UserPlus,
  FileText,
  FileCheck,
  FileX,
  DollarSign,
  Settings,
  LogOut,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const sections = [
  {
    title: 'Dashboard',
    items: [{ name: 'Home', icon: Home, href: '/Dashboard' }],
  },
  {
    title: 'Products',
    items: [
      { name: 'Create Product', icon: Package, href: '/products/create' },
      { name: 'Products List', icon: ShoppingCart, href: '/products' },
    ],
  },
  {
    title: 'Customers',
    items: [
      { name: 'Add Customer', icon: UserPlus, href: '/customers' },
      { name: 'Customers List', icon: Users, href: '/customers/list' },
    ],
  },
  {
    title: 'Invoices',
    items: [
      { name: 'Create Invoice', icon: FileText, href: '/invoice' },
      { name: 'Invoice List', icon: FileText, href: '/invoice/list' },
      { name: 'Verified Invoices', icon: FileCheck, href: '/invoice/list/verified' },
      { name: 'Deleted Invoices', icon: FileX, href: '/invoice/list/deleted' },
      { name: 'FBR Submitted', icon: FileText, href: '/invoice/list/fbr-submitted' },
      { name: 'Paid Invoices', icon: DollarSign, href: '/invoice/list/paid' },
    ],
  },
  {
    title: 'Settings',
    items: [{ name: 'Settings', icon: Settings, href: '/settings' }],
  },
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
      if (!res.ok) throw new Error('Logout failed');
      router.replace('/login');
    } catch (err: any) {
      alert(err?.message || 'Failed to logout.');
      setLoading(false);
    }
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col shadow-lg">
      {/* Logo */}
      <div className="px-6 py-5 text-2xl font-bold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-gray-700">
        Admin Panel
      </div>

      {/* Sections */}
      <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
        {sections.map((section) => (
          <div key={section.title}>
            <h3 className="px-4 mb-2 text-xs font-semibold text-gray-500 uppercase dark:text-gray-400">
              {section.title}
            </h3>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-2 rounded-lg text-gray-700 dark:text-gray-200 text-sm transition-all duration-150
                      ${active ? 'bg-blue-100 text-blue-700 font-semibold dark:bg-blue-700 dark:text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                  >
                    <Icon size={18} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={handleLogout}
          disabled={loading}
          aria-busy={loading}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md font-medium transition
            ${loading ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-800 dark:text-gray-500' : 'text-gray-600 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-500'}`}
        >
          <LogOut size={18} />
          {loading ? 'Signing out...' : 'Logout'}
        </button>
      </div>
    </aside>
  );
}
