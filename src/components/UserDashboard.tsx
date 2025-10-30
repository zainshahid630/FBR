'use client';
import React from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import UserSidebar from './UserSidebar';

interface DashboardShellProps {
  children: React.ReactNode;
  user?:any
}

export default function UserDashboard({ children , user }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <UserSidebar />
      <div className="ml-64 flex flex-col">
        <Topbar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
