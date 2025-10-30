'use client';
import React, { useState } from 'react';

export default function CustomerMiniModal({ onCreated }: { onCreated?: (customer:any)=>void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string|null>(null);

  async function submit() {
    setErr(null);
    if (!name.trim()) return setErr('Name required');
    setLoading(true);
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Error');
      setOpen(false);
      setName(''); setPhone('');
      if (onCreated) onCreated(json);
    } catch (e: any) {
      setErr(e?.message || 'Server error');
    } finally { setLoading(false); }
  }

  return (
    <>
      <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={()=>setOpen(true)}>Add Customer</button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white p-4 rounded shadow w-96">
            <h3 className="font-semibold mb-2">Quick Add Customer</h3>
            {err && <div className="text-sm text-red-600 mb-2">{err}</div>}
            <div className="mb-2">
              <label className="block text-sm">Name</label>
              <input className="mt-1 w-full border rounded px-2 py-1" value={name} onChange={e=>setName(e.target.value)} />
            </div>
            <div className="mb-2">
              <label className="block text-sm">Phone</label>
              <input className="mt-1 w-full border rounded px-2 py-1" value={phone} onChange={e=>setPhone(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1 border rounded" onClick={()=>setOpen(false)}>Cancel</button>
              <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={submit} disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
