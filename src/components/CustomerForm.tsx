'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export type CustomerData = {
  id?: number;
  name: string;
  business_name?: string;
  ntn?: string;
  phone?: string;
  whatsapp?: string;
  gst?: string;
  address?: string;
};

export default function CustomerForm({ initial, onSaved }: { initial?: Partial<CustomerData> | null, onSaved?: (data?: any)=>void }) {
  const router = useRouter();


  const [form, setForm] = useState<CustomerData>({
    name: initial?.name ?? '',
    business_name: initial?.business_name ?? '',
    ntn: initial?.ntn ?? '',
    phone: initial?.phone ?? '',
    whatsapp: initial?.whatsapp ?? '',
    gst: initial?.gst ?? '',
    address: initial?.address ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function update<K extends keyof CustomerData>(k: K, v: CustomerData[K]) {
    setForm(s => ({ ...s, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!form.name || !form.name.trim()) return setErr('Name is required');

    setLoading(true);
    try {
      if (initial?.id) {
        // edit
        const res = await fetch(`/api/customers/${initial.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || 'Update failed');
        if (onSaved) onSaved(json.customer);
        // else router.back();
      } else {
        // create
        const res = await fetch('/api/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || 'Create failed');
        if (onSaved) onSaved(json);
        // else router.push('/dashboard/customers');
      }
    } catch (err: any) {
      setErr(err?.message || 'Server error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-5 rounded shadow space-y-3">
      {err && <div className="text-sm text-red-600">{err}</div>}
      <div>
        <label className="block text-sm font-medium">Name *</label>
        <input className="mt-1 w-full border rounded px-2 py-1" value={form.name} onChange={e=>update('name', e.target.value)} required />
      </div>

      <div>
        <label className="block text-sm font-medium">Business Name</label>
        <input className="mt-1 w-full border rounded px-2 py-1" value={form.business_name} onChange={e=>update('business_name', e.target.value)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-sm">NTN</label>
          <input className="mt-1 w-full border rounded px-2 py-1" value={form.ntn} onChange={e=>update('ntn', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Phone</label>
          <input className="mt-1 w-full border rounded px-2 py-1" value={form.phone} onChange={e=>update('phone', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm">Whatsapp</label>
          <input className="mt-1 w-full border rounded px-2 py-1" value={form.whatsapp} onChange={e=>update('whatsapp', e.target.value)} />
        </div>
      </div>

      <div>
        <label className="block text-sm">GST</label>
        <input className="mt-1 w-full border rounded px-2 py-1" value={form.gst} onChange={e=>update('gst', e.target.value)} />
      </div>

      <div>
        <label className="block text-sm">Address</label>
        <textarea className="mt-1 w-full border rounded px-2 py-1" value={form.address} onChange={e=>update('address', e.target.value)} />
      </div>

      <div className="flex gap-2">
        <button disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded">{loading ? 'Saving...' : initial?.id ? 'Save Changes' : 'Create Customer'}</button>
        <button type="button" onClick={()=>{ if (initial?.id) history.back(); else { setForm({ name:'', business_name:'', ntn:'', phone:'', whatsapp:'', gst:'', address:'' }); } }} className="px-4 py-2 border rounded">Reset</button>
      </div>
    </form>
  );
}
