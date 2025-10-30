'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProductForm({ onCreated }: { onCreated?: () => void }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [skuId, setSkuId] = useState('');
  const [stock, setStock] = useState(0);
  const [rate, setRate] = useState(0);
  const [warrantyType, setWarrantyType] = useState<'1month'|'1year'|'custom'>('1month');
  const [customWarranty, setCustomWarranty] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const warrantyMonths = warrantyType === '1month' ? 1 : warrantyType === '1year' ? 12 : customWarranty;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!name || rate <= 0) {
      setErr('Name and Rate are required');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, skuId: skuId || null, stock, rate, warrantyMonths }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json?.message || 'Create failed');
      } else {
        setName(''); setSkuId(''); setStock(0); setRate(0); setCustomWarranty(0);
        if (onCreated) onCreated();
        else router.refresh();
      }
    } catch (e: any) {
      setErr(e?.message || 'Server error');
    } finally { setLoading(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow space-y-3">
      {err && <div className="text-sm text-red-600">{err}</div>}
      <div>
        <label className="block text-sm">Name</label>
        <input value={name} onChange={e=>setName(e.target.value)} className="w-full border rounded px-2 py-1"/>
      </div>
      <div>
        <label className="block text-sm">SKU (optional)</label>
        <input value={skuId} onChange={e=>setSkuId(e.target.value)} className="w-full border rounded px-2 py-1"/>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-sm">Stock</label>
          <input type="number" value={stock} onChange={e=>setStock(Number(e.target.value))} className="w-full border rounded px-2 py-1"/>
        </div>
        <div>
          <label className="block text-sm">Rate</label>
          <input type="number" step="0.01" value={rate} onChange={e=>setRate(Number(e.target.value))} className="w-full border rounded px-2 py-1"/>
        </div>
        <div>
          <label className="block text-sm">Warranty</label>
          <select value={warrantyType} onChange={e=>setWarrantyType(e.target.value as any)} className="w-full border rounded px-2 py-1">
            <option value="1month">1 month</option>
            <option value="1year">1 year</option>
            <option value="custom">Custom (months)</option>
          </select>
          {warrantyType === 'custom' && (
            <input type="number" value={customWarranty} onChange={e=>setCustomWarranty(Number(e.target.value))} className="w-full border rounded px-2 py-1 mt-1" placeholder="Months"/>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded">{loading ? 'Creating...' : 'Create Product'}</button>
      </div>
    </form>
  );
}
