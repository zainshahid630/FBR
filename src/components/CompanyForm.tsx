// src/components/CompanyForm.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

type FormState = {
  email: string;
  password: string;
  companyName: string;
  subscriptionAmount: string;
  subscriptionType: 'Monthly' | 'Yearly' | 'One Time';
  dateCreation?: string;
};

export default function CompanyForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>({
    email: '',
    password: '',
    companyName: '',
    subscriptionAmount: '0.00',
    subscriptionType: 'Monthly',
    dateCreation: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function onChange<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // basic front-side validation
    if (!form.email || !form.password || !form.companyName) {
      setError('Email, password, and company name are required.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          companyName: form.companyName,
          subscriptionAmount: form.subscriptionAmount,
          subscriptionType: form.subscriptionType,
          dateCreation: form.dateCreation || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'Failed to create company');
        setLoading(false);
        return;
      }

      setSuccess('Company created successfully.');
      setForm({
        email: '',
        password: '',
        companyName: '',
        subscriptionAmount: '0.00',
        subscriptionType: 'Monthly',
        dateCreation: '',
      });

      // Optionally navigate to companies list or company details page
      // router.push('/dashboard/companies'); // or show details
    } catch (err: any) {
      setError(err?.message || 'Server error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-md shadow border">
      {error && <div className="text-sm text-red-600">{error}</div>}
      {success && <div className="text-sm text-green-600">{success}</div>}

      <div>
        <label className="block text-sm font-medium text-gray-700">Company Name</label>
        <input
          type="text"
          value={form.companyName}
          onChange={(e) => onChange('companyName', e.target.value)}
          className="mt-1 w-full border rounded px-3 py-2"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Contact Email</label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => onChange('email', e.target.value)}
          className="mt-1 w-full border rounded px-3 py-2"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Password</label>
        <input
          type="password"
          value={form.password}
          onChange={(e) => onChange('password', e.target.value)}
          className="mt-1 w-full border rounded px-3 py-2"
          required
        />
        <p className="text-xs text-gray-500 mt-1">This password will be the company admin login. They can change it later.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">Subscription Type</label>
          <select
            value={form.subscriptionType}
            onChange={(e) => onChange('subscriptionType', e.target.value as any)}
            className="mt-1 w-full border rounded px-3 py-2"
          >
            <option>Monthly</option>
            <option>Yearly</option>
            <option>One Time</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Subscription Amount</label>
          <input
            type="number"
            step="0.01"
            value={form.subscriptionAmount}
            onChange={(e) => onChange('subscriptionAmount', e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Date Creation</label>
          <input
            type="date"
            value={form.dateCreation}
            onChange={(e) => onChange('dateCreation', e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Company'}
        </button>

        <button
          type="button"
          onClick={() =>
            setForm({
              email: '',
              password: '',
              companyName: '',
              subscriptionAmount: '0.00',
              subscriptionType: 'Monthly',
              dateCreation: '',
            })
          }
          className="px-4 py-2 border rounded"
        >
          Reset
        </button>
      </div>
    </form>
  );
}
