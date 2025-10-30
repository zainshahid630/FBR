// src/app/companies/page.tsx
'use client';
import DashboardShell from '@/components/DashboardShell';
import React, { useEffect, useState } from 'react';
// import Nav from '@/components/Nav';

interface Company {
  id: number;
  name: string;
  contact_email: string;
  subscription_type: string;
  subscription_amount: number;
  created_at: string;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const fetchCompanies = async (pageNum: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/companies?page=${pageNum}&limit=${limit}`);
      const data = await res.json();

      if (res.ok) {
        setCompanies(data.companies);
        setTotalPages(data.pagination.totalPages);
      } else {
        console.error(data.error);
      }
    } catch (error) {
      console.error('Error fetching companies:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies(page);
  }, [page]);

  return (
    <DashboardShell>
    <div className="min-h-screen bg-gray-50 text-gray-800">

      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">Companies</h1>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div className="overflow-x-auto border rounded-lg shadow-sm">
            <table className="min-w-full bg-white border-collapse">
              <thead>
                <tr className="bg-gray-100 text-left text-sm font-semibold">
                  <th className="p-3 border-b">#</th>
                  <th className="p-3 border-b">Company Name</th>
                  <th className="p-3 border-b">Email</th>
                  <th className="p-3 border-b">Subscription Type</th>
                  <th className="p-3 border-b">Amount</th>
                  <th className="p-3 border-b">Created</th>
                </tr>
              </thead>
              <tbody>
                {companies.length > 0 ? (
                  companies.map((c, idx) => (
                    <tr key={c.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{(page - 1) * limit + idx + 1}</td>
                      <td className="p-3 font-medium">{c.name}</td>
                      <td className="p-3">{c.contact_email}</td>
                      <td className="p-3">{c.subscription_type}</td>
                      <td className="p-3">${c.subscription_amount}</td>
                      <td className="p-3">
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-3 text-center text-gray-500">
                      No companies found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="flex justify-center items-center mt-4 gap-3">
          <button
            className="px-3 py-1 rounded border disabled:opacity-50"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            className="px-3 py-1 rounded border disabled:opacity-50"
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
    </DashboardShell>
  );
}
