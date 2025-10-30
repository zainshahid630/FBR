'use client';
import React from 'react';
import { Bell, User } from 'lucide-react';

export default function Topbar() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between bg-white border-b border-gray-200 h-16 px-6 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-800">Welcome Back 👋</h1>

      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-gray-100 rounded-full">
          <Bell size={20} className="text-gray-600" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
            <User className="text-blue-700" size={18} />
          </div>
          <span className="text-gray-800 font-medium">Admin</span>
        </div>
      </div>
    </header>
  );
}
