// src/components/Sidebar.tsx
'use client';
import React, { useState } from 'react';
import { Home, Users, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';


const menuItems = [
//   { name: 'Dashboard', icon: Home, href: '/dashboard' },
//   { name: 'Users', icon: Users, href: '/dashboard/users' },
//   { name: 'Settings', icon: Settings, href: '/dashboard/settings' },
  { name: 'Create Companies', icon: Home, href: '/dashboard/companies' },
  { name: 'List Companies', icon: Home, href: '/companies' },

];


const menuItems_1 = [
    //   { name: 'Dashboard', icon: Home, href: '/dashboard' },
    //   { name: 'Users', icon: Users, href: '/dashboard/users' },
    //   { name: 'Settings', icon: Settings, href: '/dashboard/settings' },
      { name: 'Products', icon: Home, href: '/product/create' },
    //   { name: 'List Companies', icon: Home, href: '/companies' },
    
    ];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || 'Logout failed');
      }

      // Successful logout — navigate to login.
      // Use replace so user can't go back to protected pages with back button.
      router.replace('/login');
    } catch (err: any) {
      console.error('Logout error', err);
      // Minimal UX feedback; replace with your toast/alert system if you have one
      alert(err?.message || 'Failed to logout. Please try again.');
      setLoading(false);
    }
  }



  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 shadow-sm flex flex-col">
      <div className="px-6 py-4 text-2xl font-bold text-gray-800 border-b border-gray-200">
        My Dashboard
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1">
        {   menuItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg text-gray-700 transition ${
                active ? 'bg-blue-100 text-blue-700 font-medium' : 'hover:bg-gray-100'
              }`}
            >
              <Icon size={18} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          disabled={loading}
          aria-busy={loading}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md transition ${
            loading ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:text-red-600'
          }`}
        >
          <LogOut size={18} />
          {loading ? 'Signing out...' : 'Logout'}
        </button>
      </div>
    </aside>
  );
}
