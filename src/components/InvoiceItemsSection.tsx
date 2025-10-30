import React from 'react';
import InvoiceItems, { InvoiceItem } from './InvoiceItems';

type Header = {
  dateCreated: string;
  type: 'Sale Invoice' | 'Debit Note' | 'Credit Note';
  invoiceRefNo: string;
  scenarioId: string;
};

type Props = {
  items: InvoiceItem[];
  setItems: React.Dispatch<React.SetStateAction<InvoiceItem[]>>;
  scenarioId: string;
  docTypes: Array<{ docTypeId: string; docDescription: string }>;
  scenarios: Array<{ value: string; label: string }>;
  invoiceHeader: Header;
  setInvoiceHeader: React.Dispatch<React.SetStateAction<Header>>;
  isSandbox: boolean;
};

export default function InvoiceItemsSection({
  items,
  setItems,
  scenarioId,
  docTypes,
  scenarios,
  invoiceHeader,
  setInvoiceHeader,
  isSandbox,
}: Props) {
  return (
    <section>
      <h3 className="text-lg font-medium mb-3">Invoice Details</h3>

      

      <div>
        <label className="block text-sm font-medium mb-1">Products</label>
        <InvoiceItems
          items={items}
          setItems={setItems}
          scenarioId={scenarioId}
        />
      </div>
    </section>
  );
}