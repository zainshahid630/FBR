'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Invoice = {
  id: number;
  invoice_no: string;
  date_created: string;
  type: string;
  po_number?: string;
  customer_name: string;
};

export default function InvoicesList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [verified, setVerified] = useState(false);
  const [fbrSubmitted, setFbrSubmitted] = useState(false);
  const [customerName, setCustomerName] = useState('');

  async function fetchInvoices(p = 1, signal?: AbortSignal) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(p),
        limit: '10',
        Verified: verified ? '1' : '0',
        Fbr_Submitted: fbrSubmitted ? '1' : '0',
        customer_name: customerName || '',
        date_from: dateFrom || '',
        date_to: dateTo || '',
      });

      const res = await fetch(`/api/invoices?${params.toString()}`, { signal });
      if (!res.ok) throw new Error('Failed to fetch invoices');
      const json = await res.json();
      setInvoices(json.invoices || []);
      setTotalPages(json.pagination?.totalPages ?? 1);
      setPage(json.pagination?.page ?? p);
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setError(err.message ?? 'Failed to load invoices');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    fetchInvoices(page, controller.signal);
    return () => controller.abort();
  }, [page, verified, fbrSubmitted, customerName, dateFrom, dateTo]);

  function formatDate(d: string) {
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return d;
      return dt.toLocaleDateString();
    } catch {
      return d;
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold mb-2">Invoices</h1>

      {/* Filters */}
      <div className="mb-4 bg-white dark:bg-gray-800 p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="border rounded px-2 py-1"
            placeholder="From"
          />
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="border rounded px-2 py-1"
            placeholder="To"
          />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} />
            Verified
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={fbrSubmitted} onChange={e => setFbrSubmitted(e.target.checked)} />
            FBR Submitted
          </label>
          <input
            type="text"
            placeholder="Customer name"
            value={customerName}
            onChange={e => setCustomerName(e.target.value)}
            className="border rounded px-2 py-1"
          />
        </div>
        <div className="mt-2">
          <button
            onClick={() => fetchInvoices(1)}
            className="px-3 py-1 bg-blue-600 text-white rounded"
          >
            Apply
          </button>
          <button
            onClick={() => {
              setVerified(false);
              setFbrSubmitted(false);
              setCustomerName('');
              setDateFrom('');
              setDateTo('');
              fetchInvoices(1);
            }}
            className="ml-2 px-3 py-1 border rounded"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Table */}
      {error && <div className="text-red-600 p-3 rounded bg-red-50">{error}</div>}

      {loading ? (
        <div className="p-4 text-center text-gray-500">Loading...</div>
      ) : invoices.length === 0 ? (
        <div className="p-4 bg-white dark:bg-gray-800 rounded shadow text-gray-500">No invoices found.</div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Invoice No</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Date</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Type</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Customer</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">PO Number</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 dark:text-gray-200">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                  <td className="px-4 py-2">{inv.invoice_no}</td>
                  <td className="px-4 py-2">{formatDate(inv.date_created)}</td>
                  <td className="px-4 py-2">{inv.type}</td>
                  <td className="px-4 py-2">{inv.customer_name}</td>
                  <td className="px-4 py-2">{inv.po_number ?? '-'}</td>
                  <td className="px-4 py-2 flex gap-3">
                    <Link href={`/invoice/edit/${inv.id}`} className="text-blue-600 hover:underline">Edit</Link>
                    <Link href={`/invoice/detail/${inv.id}`} className="text-blue-600 hover:underline">Detail</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {invoices.length > 0 && (
        <div className="flex gap-2 items-center mt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <span className="px-3 py-1 border rounded">Page {page} of {totalPages}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
          <button onClick={() => fetchInvoices(page)} className="ml-3 px-3 py-1 border rounded">
            Refresh
          </button>
        </div>
      )}
    </div>
  );
}
