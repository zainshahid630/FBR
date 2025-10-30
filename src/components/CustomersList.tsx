'use client';
import React, { useEffect, useState } from 'react';
import CustomerMiniModal from './CustomerMiniModal';

type Customer = {
  id:number; name:string; business_name?:string|null; phone?:string|null; created_at:string;
};

export default function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  async function fetchList(p = page) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(p));
      params.set('limit', String(limit));
      if (q.trim()) params.set('q', q.trim());
      const res = await fetch('/api/customers?' + params.toString());
      const json = await res.json();
      if (res.ok) {
        setCustomers(json.customers || []);
        setTotalPages(json.pagination?.totalPages || 1);
        setPage(json.pagination?.page || p);
      } else {
        console.error(json);
      }
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  }

  useEffect(()=>{ fetchList(1); }, []);

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <input className="border rounded px-2 py-1" placeholder="Search name / phone" value={q} onChange={e=>setQ(e.target.value)} />
        <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={()=>fetchList(1)}>Search</button>
        <button className="px-3 py-1 border rounded" onClick={()=>{ setQ(''); fetchList(1); }}>Reset</button>

        <div className="ml-auto flex items-center gap-2">
          <CustomerMiniModal onCreated={()=>fetchList(1)} />
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2">#</th>
              <th className="p-2">Name</th>
              <th className="p-2">Business</th>
              <th className="p-2">Phone</th>
              <th className="p-2">Added</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody style={{textAlignLast:'center' }}>
            {loading ? <tr><td colSpan={6} className="p-4">Loading...</td></tr> :
              customers.length ? customers.map((c,i)=>(
                <tr key={c.id} className="border-b">
                  <td className="p-2">{(page-1)*limit + i + 1}</td>
                  <td className="p-2">{c.name}</td>
                  <td className="p-2">{c.business_name ?? '-'}</td>
                  <td className="p-2">{c.phone ?? '-'}</td>
                  <td className="p-2">{new Date(c.created_at).toLocaleDateString()}</td>
                  <td className="p-2">
                    <a href={`/customers/${c.id}`} className="px-2 py-1 border rounded">Edit</a>
                  </td>
                </tr>
              )) : <tr><td colSpan={6} className="p-4 text-center text-gray-500">No customers</td></tr>
            }
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3 justify-center mt-3">
        <button disabled={page<=1} onClick={()=>{ setPage(page-1); fetchList(page-1); }} className="px-3 py-1 border rounded">Prev</button>
        <span>Page {page} of {totalPages}</span>
        <button disabled={page>=totalPages} onClick={()=>{ setPage(page+1); fetchList(page+1); }} className="px-3 py-1 border rounded">Next</button>
      </div>
    </div>
  );
}
