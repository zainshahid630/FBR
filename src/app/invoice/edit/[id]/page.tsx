"use client"
import React, { useState, useEffect } from 'react';
import DashboardShell from '@/components/DashboardShell';
import CreateInvoiceForm from '@/components/CreateInvoiceForm';
import { useParams } from 'next/navigation';

export default function EditInvoicePage() {
  const params = useParams();
  const [invoiceData, setInvoiceData] = useState<any>(null);

  useEffect(()=>{
    async function fetchInvoice() {
      const res = await fetch(`/api/invoices/${params.id}`);
      const json = await res.json();
      if(json.invoice) setInvoiceData({...json.invoice, items: json.items});
    }
    fetchInvoice();
  }, [params.id]);

  if(!invoiceData) return <div>Loading...</div>;

  return (
    <DashboardShell>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-semibold mb-4">Edit Invoice</h1>
        {/* pass invoiceData to form component */}
        <CreateInvoiceForm invoice={invoiceData} />
      </div>
    </DashboardShell>
  );
}
