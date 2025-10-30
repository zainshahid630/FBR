'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Example API call (replace with your real endpoint)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        Swal.fire({
          title: 'Login Successful',
          text: 'Redirecting to dashboard...',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
          background: '#0f0f0f',
          color: '#fff',
        });
        router.push('/Dashboard');
      } else {
        Swal.fire({
          title: 'Access Denied',
          text: data?.message || 'Invalid credentials',
          icon: 'error',
          confirmButtonColor: '#ef4444',
          background: '#0f0f0f',
          color: '#fff',
        });
      }
    } catch (error) {
      Swal.fire({
        title: 'Error',
        text: 'Server error. Please try again later.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        background: '#0f0f0f',
        color: '#fff',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="space-y-5">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
          Email Address
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-200"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-200"
          placeholder="********"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all duration-200"
      >
        {loading ? 'Signing In...' : 'Sign In'}
      </button>
    </form>
  );
}
