'use client';
import React from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

interface DashboardShellProps {
  children: React.ReactNode;
  user?:any
}

export default function DashboardShell({ children , user }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Sidebar  user={user}/>
      <div className="ml-64 flex flex-col">
        <Topbar />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
