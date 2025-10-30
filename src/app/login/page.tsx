'use client';
import React from 'react';
import LoginForm from '@/components/LoginForm';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.2),transparent_60%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(147,51,234,0.2),transparent_60%)]"></div>

      <div className="relative z-10 w-full max-w-md mx-auto p-8 bg-black/50 border border-gray-800 backdrop-blur-md rounded-2xl shadow-2xl">
        <h1 className="text-center text-3xl font-bold text-white mb-6 tracking-wide">
          Welcome Back
        </h1>
        <p className="text-center text-gray-400 mb-8 text-sm">
          Authorized access only. Enter your credentials to continue.
        </p>

        <LoginForm />

        <p className="mt-8 text-center text-sm text-gray-500">
          No account creation available. Contact your administrator.
        </p>
      </div>
    </div>
  );
}
