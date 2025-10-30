'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
// import SellerSection from './SellerSection';
// import BuyerSection from './BuyerSection';
// import InvoiceItemsSection from './InvoiceItemsSection';
import { useReferenceData } from './ReferenceDataProvider';
import type { InvoiceItem } from './InvoiceItems';
import SellerSection from './SellerSection';
import BuyerSection from './BuyerSection';
import InvoiceItemsSection from './InvoiceItemsSection';

type Props = {
  invoice?: any;               // existing invoice for edit
};

export default function CreateInvoiceForm({ invoice }: Props) {
  const router = useRouter();
  const { docTypes, scenarios } = useReferenceData();

  /* ---------- high-level state only ---------- */
  const [seller, setSeller] = useState({
    ntnCnic: '',
    businessName: '',
    province: 'Punjab',
    address: '',
  });
  const [buyer, setBuyer] = useState({
    customerId: undefined as number | undefined,
    ntnCnic: '',
    businessName: '',
    province: 'Punjab',
    address: '',
    registrationType: 'Registered' as 'Registered' | 'Unregistered',
  });
  const [invoiceHeader, setInvoiceHeader] = useState({
    dateCreated: new Date().toISOString().substring(0, 10),
    type: 'Sale Invoice' as 'Sale Invoice' | 'Debit Note' | 'Credit Note',
    invoiceRefNo: '',
    scenarioId: '',
  });
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /* ---------- pre-fill when editing ---------- */
  useEffect(() => {
    if (!invoice) return;

    setSeller({
      ntnCnic: invoice.sellerNtnCnic || '',
      businessName: invoice.sellerBusinessName || '',
      province: invoice.sellerProvince || 'Punjab',
      address: invoice.sellerAddress || '',
    });

    setBuyer({
      customerId: invoice.customer_id,
      ntnCnic: invoice.buyerNtnCnic || '',
      businessName: invoice.buyerBusinessName || '',
      province: invoice.buyerProvince || '',
      address: invoice.buyerAddress || '',
      registrationType: invoice.buyerRegistrationType || 'Registered',
    });

    setInvoiceHeader({
      dateCreated: invoice.date_created?.substring(0, 10) || new Date().toISOString().substring(0, 10),
      type: invoice.type || 'Sale Invoice',
      invoiceRefNo: invoice.invoiceRefNo || '',
      scenarioId: invoice.scenarioId || '',
    });

    setItems(invoice.items || []);
  }, [invoice]);

  /* ---------- fetch seller data from settings ---------- */
  useEffect(() => {
    async function fetchSeller() {
      try {
        const res = await fetch('/api/settings');
        const data = await res.json();
        setSeller((s) => ({
          ...s,
          ntnCnic: data.settings.ntn ?? '',
          businessName: data.settings.business_name ?? '',
          address: data.settings.address ?? '',
        }));
      } catch {
        // silently ignore – UI will show empty fields
      }
    }
    fetchSeller();
  }, []);

  /* ---------- validation (centralised) ---------- */
  const validate = () => {

    console.log('buyer',buyer )
    // if (!buyer.customerId || !buyer.ntnCnic) return 'Buyer NTN/CNIC required';
    // if (!buyer.businessName) return 'Buyer Business Name required';
    // if (!buyer.province) return 'Buyer Province required';
    // if (!buyer.address) return 'Buyer Address required';
    // if (!seller.ntnCnic) return 'Seller NTN/CNIC required';
    // if (!seller.businessName) return 'Seller Business Name required';
    // if (!seller.address) return 'Seller Address required';
    if (!invoiceHeader.dateCreated.match(/^\d{4}-\d{2}-\d{2}$/))
      return 'Invalid date format (YYYY-MM-DD)';
    if (invoiceHeader.type === 'Debit Note' && !invoiceHeader.invoiceRefNo)
      return 'Invoice Reference No. required for Debit Note';
    if (process.env.NODE_ENV !== 'production' && !invoiceHeader.scenarioId)
      return 'Scenario ID required for sandbox';
    if (items.length === 0) return 'Add at least one item';

    // item-level checks
    for (const it of items) {
      if (!it.hsCode) return 'HS Code required for all items';
      if (!it.productDescription) return 'Product Description required';
      if (!it.rate) return 'Tax Rate required';
      if (!it.uom) return 'UOM required';
      if (it.quantity <= 0) return 'Quantity must be > 0';
      if (it.valueSalesExcludingST < 0) return 'Value Excluding ST must be ≥ 0';
      if (it.totalValues < 0) return 'Total Value must be ≥ 0';
      if (it.fixedNotifiedValueOrRetailPrice < 0) return 'Fixed/Retail Price must be ≥ 0';
      if (it.salesTaxApplicable < 0) return 'Sales Tax Applicable must be ≥ 0';
      if (it.salesTaxWithheldAtSource < 0) return 'Sales Tax Withheld must be ≥ 0';
      if (!it.saleType) return 'Sale Type required';

      // scenario-specific
      if (invoiceHeader.scenarioId === 'SN009' && it.saleType !== 'Cotton Ginners')
        return 'Sale Type must be Cotton Ginners for SN009';
      if (invoiceHeader.scenarioId === 'SN009' && buyer.registrationType !== 'Registered')
        return 'Buyer must be Registered for SN009';
      if (invoiceHeader.scenarioId === 'SN013' && it.uom !== 'KWH')
        return 'UOM must be KWH for SN013';
      if (invoiceHeader.scenarioId === 'SN022' && it.hsCode !== '2829.1100')
        return 'HS Code must be 2829.1100 for SN022';
      if (invoiceHeader.scenarioId === 'SN008' && it.saleType !== '3rd Schedule Goods')
        return 'Sale Type must be 3rd Schedule Goods for SN008';
      if (['SN017', 'SN018'].includes(invoiceHeader.scenarioId) && it.fedPayable === undefined)
        return 'FED Payable required for SN017/SN018';
      if (invoiceHeader.scenarioId === 'SN012' && it.uom !== 'Liter')
        return 'UOM must be Liter for SN012';
    }

    // business rules
    if (buyer.ntnCnic === seller.ntnCnic) return 'Self-invoicing not allowed (Error 0058)';
    if (
      items.some((i) => i.valueSalesExcludingST > 20000 && i.rate === '5%')
    ) {
      return 'Rate 5% not allowed for sales value > 20,000 (Error 0079)';
    }

    return null;
  };

  /* ---------- submit ---------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const validationError = validate();
    if (validationError) {
      setErr(validationError);
      return;
    }

    setLoading(true);
    try {
      const url = invoice ? `/api/invoices/${invoice.id}` : '/api/invoices';
      const method = invoice ? 'PUT' : 'POST';

      const payload = {
        customer_id: buyer.customerId,
        buyerNtnCnic: buyer.ntnCnic,
        buyerBusinessName: buyer.businessName,
        buyerProvince: "Punjab",
        buyerAddress: buyer.address,
        buyerRegistrationType: buyer.registrationType,
        sellerNtnCnic: seller.ntnCnic,
        sellerBusinessName: seller.businessName,
        sellerProvince: seller.province,
        sellerAddress: seller.address,
        date_created: invoiceHeader.dateCreated,
        type: invoiceHeader.type,
        invoiceRefNo: invoiceHeader.invoiceRefNo,
        scenarioId:
          process.env.NODE_ENV === 'production' ? undefined : invoiceHeader.scenarioId,
        items,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        const friendly = {
          '0001': 'Seller not registered for sales tax.',
          '0002': 'Invalid Buyer NTN/CNIC.',
          '0052': 'Invalid HS Code.',
          '0046': 'Invalid tax rate.',
          '0058': 'Self-invoicing not allowed.',
          '0079': 'Rate 5% not allowed for sales > 20,000.',
          '0100': 'Cotton Ginners allowed only for registered buyers.',
          '0164': 'UOM must be KWH for Electricity.',
        }[json?.errorCode] || json?.message || 'Error saving invoice';

        throw new Error(friendly);
      }

      router.push('/invoice');
    } catch (ex: any) {
      setErr(ex.message);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    async function fetchSeller() {
      try {
        const res = await fetch('/api/invoices/generate-invoice-no');
        const data = await res.json();
        console.log(data.invoice_no,'dataUnique' )
        setInvoiceHeader((h) => ({
          ...h,
          invoiceRefNo:data.invoice_no,
        }))
        
        // setSeller((s) => ({
        //   ...s,
        //   ntnCnic: data.settings.ntn ?? '',
        //   businessName: data.settings.business_name ?? '',
        //   address: data.settings.address ?? '',
        // }));
      } catch {
        // silently ignore – UI will show empty fields
      }
    }
    fetchSeller();
  }, []);
  return (
    <form
      className="space-y-6 bg-white p-6 rounded-lg shadow"
      onSubmit={handleSubmit}
    >
      {err && <div className="text-red-600">{err}</div>}

      {/* ---------- 3 sub-components ---------- */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div>
          <label className="block text-sm font-medium">Date</label>
          <input
            type="date"
            className="mt-1 border px-2 py-1 w-full"
            value={invoiceHeader.dateCreated}
            onChange={(e) =>
              setInvoiceHeader((h) => ({
                ...h,
                dateCreated: e.target.value,
              }))
            }
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Invoice Type</label>
          <select
            className="mt-1 border px-2 py-1 w-full"
            value={invoiceHeader.type}
            onChange={(e) =>
              setInvoiceHeader((h) => ({
                ...h,
                type: e.target.value as any,
              }))
            }
            required
          >
            {docTypes.map((d) => (
              <option key={d.label} value={d.label}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium">
            Invoice Reference No. (for Debit/Credit)
          </label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={invoiceHeader.invoiceRefNo}
            onChange={(e) =>
              setInvoiceHeader((h) => ({
                ...h,
                invoiceRefNo: e.target.value,
              }))
            }
            disabled={invoiceHeader.type === 'Sale Invoice'}
            required={invoiceHeader.type === 'Debit Note'}
          />
        </div>
      </div>

      {/* {isSandbox && ( */}
        <div className="mb-4">
          <label className="block text-sm font-medium">Sandbox Scenario</label>
          <select
            className="mt-1 border px-2 py-1 w-full"
            value={invoiceHeader.scenarioId}
            onChange={(e) =>
              setInvoiceHeader((h) => ({
                ...h,
                scenarioId: e.target.value,
              }))
            }
            required
          >
            <option value="">Select Scenario</option>
            {scenarios.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      {/* )} */}
      <SellerSection seller={seller} setSeller={setSeller} />
      <BuyerSection buyer={buyer} setBuyer={setBuyer} />
      <InvoiceItemsSection
        items={items}
        setItems={setItems}
        scenarioId={invoiceHeader.scenarioId}
        docTypes={docTypes}
        scenarios={scenarios}
        invoiceHeader={invoiceHeader}
        setInvoiceHeader={setInvoiceHeader}
        isSandbox={process.env.NODE_ENV !== 'production'}
      />

      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400"
      >
        {loading ? 'Saving…' : invoice ? 'Update Invoice' : 'Create Invoice'}
      </button>
    </form>
  );
}