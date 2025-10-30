'use client';
import React, { useEffect, useState } from 'react';

type Product = {
  id: number;
  name: string;
  skuId?: string | null;
  stock: number;
  rate: number;
  warrantyMonths: number;
  created_at: string;
};

export default function ProductsList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // filters
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [rateMin, setRateMin] = useState<number | ''>('');
  const [rateMax, setRateMax] = useState<number | ''>('');
  const [addedFrom, setAddedFrom] = useState('');
  const [addedTo, setAddedTo] = useState('');

  // add-stock state
  const [addStockId, setAddStockId] = useState<number | null>(null);
  const [addAmount, setAddAmount] = useState<number>(0);
  const [addNote, setAddNote] = useState<string>('');
  const [opLoading, setOpLoading] = useState(false);

  async function fetchProducts(p = page) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(p));
      params.set('limit', String(limit));
      if (lowStockOnly) { params.set('lowStock', 'true'); params.set('lowStockThreshold', String(lowStockThreshold)); }
      if (rateMin !== '') params.set('rateMin', String(rateMin));
      if (rateMax !== '') params.set('rateMax', String(rateMax));
      if (addedFrom) params.set('addedFrom', addedFrom);
      if (addedTo) params.set('addedTo', addedTo);

      const res = await fetch(`/api/products?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setProducts(json.products || []);
        setTotalPages(json.pagination?.totalPages || 1);
        setPage(json.pagination?.page || p);
      } else {
        console.error(json);
      }
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  }

  useEffect(()=>{ fetchProducts(1); }, []); // initial load

  function openAddStock(id: number) {
    setAddStockId(id);
    setAddAmount(0);
    setAddNote('');
  }

  async function submitAddStock() {
    if (!addStockId) return;
    if (!addAmount) return alert('Enter amount');
    setOpLoading(true);
    try {
      const res = await fetch(`/api/products/${addStockId}/add-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: addAmount, note: addNote , addStockId:addStockId }),
      });
      const json = await res.json();
      if (!res.ok) return alert(json?.message || 'Error');
      // refresh
      fetchProducts(page);
      setAddStockId(null);
    } catch (err) {
      console.error(err);
      alert('Server error');
    } finally { setOpLoading(false); }
  }

  return (
    <div>
      <div className="mb-4 bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={lowStockOnly} onChange={e=>setLowStockOnly(e.target.checked)}/> Low stock</label>
          {lowStockOnly && <input type="number" value={lowStockThreshold} onChange={e=>setLowStockThreshold(Number(e.target.value))} className="border rounded px-2 py-1" />}
          <input type="number" placeholder="Rate min" value={rateMin as any} onChange={e=>setRateMin(e.target.value === '' ? '' : Number(e.target.value))} className="border rounded px-2 py-1"/>
          <input type="number" placeholder="Rate max" value={rateMax as any} onChange={e=>setRateMax(e.target.value === '' ? '' : Number(e.target.value))} className="border rounded px-2 py-1"/>
          <input type="date" value={addedFrom} onChange={e=>setAddedFrom(e.target.value)} className="border rounded px-2 py-1"/>
          <input type="date" value={addedTo} onChange={e=>setAddedTo(e.target.value)} className="border rounded px-2 py-1"/>
        </div>
        <div className="mt-2">
          <button onClick={()=>fetchProducts(1)} className="px-3 py-1 bg-blue-600 text-white rounded">Apply</button>
          <button onClick={() => { setLowStockOnly(false); setRateMin(''); setRateMax(''); setAddedFrom(''); setAddedTo(''); fetchProducts(1); }} className="ml-2 px-3 py-1 border rounded">Reset</button>
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2">#</th>
              <th className="p-2">Name</th>
              <th className="p-2">SKU</th>
              <th className="p-2">Stock</th>
              <th className="p-2">Rate</th>
              <th className="p-2">Warranty (m)</th>
              <th className="p-2">Added</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody style={{textAlignLast:'center' }}>
            {loading ? <tr><td colSpan={8} className="p-4">Loading...</td></tr> :
              products.length ? products.map((p, i)=>(
                <tr key={p.id} className="border-b">
                  <td className="p-2">{(page-1)*limit + i + 1}</td>
                  <td className="p-2">{p?.name}</td>
                  <td className="p-2">{p?.skuId ?? '-'}</td>
                  <td className={`p-2 ${p?.stock <= lowStockThreshold ? 'text-red-600 font-semibold' : ''}`}>{p.stock}</td>
                  <td className="p-2">${p?.rate}</td>
                  <td className="p-2">{p?.warrantyMonths}</td>
                  <td className="p-2">{new Date(p.created_at).toLocaleDateString()}</td>
                  <td className="p-2">
                    <button onClick={()=>openAddStock(p.id)} className="px-2 py-1 border rounded">Add Stock</button>
                  </td>
                </tr>
              )) : <tr><td colSpan={8} className="p-4 text-center text-gray-500">No products</td></tr>
            }
          </tbody>
        </table>
      </div>

      {/* pagination */}
      <div className="flex items-center gap-3 justify-center mt-3">
        <button disabled={page<=1} onClick={()=>{ setPage(page-1); fetchProducts(page-1); }} className="px-3 py-1 border rounded">Prev</button>
        <span>Page {page} of {totalPages}</span>
        <button disabled={page>=totalPages} onClick={()=>{ setPage(page+1); fetchProducts(page+1); }} className="px-3 py-1 border rounded">Next</button>
      </div>

      {/* Add stock modal-ish area */}
      {addStockId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center">
          <div className="bg-white p-4 rounded shadow w-96">
            <h3 className="font-semibold mb-2">Add stock</h3>
            <div className="mb-2">
              <label className="block text-sm">Amount</label>
              <input type="number" value={addAmount} onChange={e=>setAddAmount(Number(e.target.value))} className="w-full border rounded px-2 py-1"/>
            </div>
            <div className="mb-2">
              <label className="block text-sm">Note</label>
              <input value={addNote} onChange={e=>setAddNote(e.target.value)} className="w-full border rounded px-2 py-1"/>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={()=>{ setAddStockId(null); }} className="px-3 py-1 border rounded">Cancel</button>
              <button onClick={submitAddStock} disabled={opLoading} className="px-3 py-1 bg-green-600 text-white rounded">{opLoading ? 'Saving...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
