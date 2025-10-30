// src/components/InvoiceItems.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useReferenceData } from './ReferenceDataProvider';

export interface Product {
  id: number;
  name: string;
  rate: string;
  uom?: string;
  hsCode?: string;
}

export interface InvoiceItem {
  hsCode: string;
  productDescription: string;
  rate: string;
  taxRate: string;
  uom: string;
  quantity: number;
  totalValues: number;
  valueSalesExcludingST: number;
  salesTaxApplicable: number;
  salesTaxWithheldAtSource: number;
  // Optional fields
  fixedNotifiedValueOrRetailPrice?: number;
  extraTax?: number;
  furtherTax?: number;
  sroScheduleNo?: string;
  fedPayable?: number;
  discount?: number;
  saleType: string;
}

interface InvoiceItemsProps {
  items: InvoiceItem[];
  setItems: React.Dispatch<React.SetStateAction<InvoiceItem[]>>;
  scenarioId?: string;
}

export default function InvoiceItems({ items, setItems, scenarioId }: InvoiceItemsProps) {
  const { uoms } = useReferenceData();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerms, setSearchTerms] = useState<string[]>(items.map(() => ''));
  const [openDropdowns, setOpenDropdowns] = useState<boolean[]>(items.map(() => false));
  const [furtherDetailsOpen, setFurtherDetailsOpen] = useState<boolean[]>(items.map(() => false));
  const dropdownRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        setProducts(data.products || []);
      } catch (e) {
        console.error('Failed to fetch products');
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      dropdownRefs.current.forEach((ref, i) => {
        if (ref && !ref.contains(e.target as Node)) {
          setOpenDropdowns((prev) => {
            const updated = [...prev];
            updated[i] = false;
            return updated;
          });
        }
      });
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addItem = () => {
    setItems([
      ...items,
      {
        hsCode: '',
        productDescription: '',
        rate: '0',
        taxRate: '18',
        uom: '',
        quantity: 1,
        totalValues: 0,
        valueSalesExcludingST: 0,
        salesTaxApplicable: 0,
        salesTaxWithheldAtSource: 0,
        saleType: 'Goods at standard rate (default)',
      },
    ]);
    setSearchTerms([...searchTerms, '']);
    setOpenDropdowns([...openDropdowns, false]);
    setFurtherDetailsOpen([...furtherDetailsOpen, false]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    const unitPrice = parseFloat(newItems[index].rate) || 0;
    const qty = newItems[index].quantity || 0;
    const taxRate = parseFloat(newItems[index].taxRate) || 0;

    const valueExclST = unitPrice * qty;
    const tax = (valueExclST * taxRate) / 100;
    const total = valueExclST + tax;

    newItems[index].valueSalesExcludingST = valueExclST;
    newItems[index].salesTaxApplicable = tax;
    newItems[index].totalValues = total;

    setItems(newItems);
  };

  const handleProductSelect = (index: number, product: Product | null) => {
    const newItems = [...items];
    if (product) {
      newItems[index].productDescription = product.name;
      newItems[index].rate = product.rate.replace('.00', '');
      newItems[index].uom = product.uom || '';
      newItems[index].hsCode = product.hsCode || '';

      const unitPrice = parseFloat(product.rate) || 0;
      const qty = newItems[index].quantity || 1;
      const taxRate = parseFloat(newItems[index].taxRate) || 18;

      const valueExclST = unitPrice * qty;
      const tax = (valueExclST * taxRate) / 100;

      newItems[index].valueSalesExcludingST = valueExclST;
      newItems[index].salesTaxApplicable = tax;
      newItems[index].totalValues = valueExclST + tax;
    } else {
      newItems[index].productDescription = searchTerms[index];
    }
    setItems(newItems);
    setOpenDropdowns((prev) => {
      const updated = [...prev];
      updated[index] = false;
      return updated;
    });
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
    setSearchTerms(searchTerms.filter((_, i) => i !== index));
    setOpenDropdowns(openDropdowns.filter((_, i) => i !== index));
    setFurtherDetailsOpen(furtherDetailsOpen.filter((_, i) => i !== index));
  };

  const getFilteredProducts = (searchTerm: string): Product[] => {
    if (!searchTerm) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.rate.includes(searchTerm)
    );
  };

  return (
    <div className="space-y-6">
      {items.map((item, index) => {
        const filteredProducts = getFilteredProducts(searchTerms[index] || '');
        return (
          <div key={index} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
            {/* Grid for main fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Product Description */}
              <div ref={(el) => (dropdownRefs.current[index] = el)} className="relative">
                <label className="block text-sm font-medium text-gray-700">Product Description *</label>
                <input
                  type="text"
                  placeholder="Search product or type manually..."
                  className="mt-1 w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
                  value={searchTerms[index] || item.productDescription || ''}
                  onChange={(e) => {
                    const newTerms = [...searchTerms];
                    newTerms[index] = e.target.value;
                    setSearchTerms(newTerms);
                    setOpenDropdowns((prev) => {
                      const updated = [...prev];
                      updated[index] = true;
                      return updated;
                    });
                    updateItem(index, 'productDescription', e.target.value);
                  }}
                  onFocus={() =>
                    setOpenDropdowns((prev) => {
                      const updated = [...prev];
                      updated[index] = true;
                      return updated;
                    })
                  }
                />
                {openDropdowns[index] && (
                  <div className="absolute z-20 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((product) => (
                        <div
                          key={product.id}
                          className="px-3 py-2 hover:bg-blue-50 cursor-pointer"
                          onClick={() => handleProductSelect(index, product)}
                        >
                          <div className="font-medium">{product.name}</div>
                          <div className="text-xs text-gray-600">
                            Unit Price: Rs. {product.rate} | UOM: {product.uom || 'N/A'} | HS: {product.hsCode || 'N/A'}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500 italic">No product found. Type manually.</div>
                    )}
                  </div>
                )}
              </div>

              {/* HS Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700">HS Code</label>
                <input
                  type="text"
                  value={item.hsCode}
                  onChange={(e) => updateItem(index, 'hsCode', e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Unit Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Unit Price *</label>
                <input
                  type="number"
                  value={item.rate}
                  onChange={(e) => updateItem(index, 'rate', e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* Sales Tax % */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Sales Tax (%) *</label>
                <input
                  type="number"
                  value={item.taxRate}
                  onChange={(e) => updateItem(index, 'taxRate', e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500"
                  min="0"
                  step="0.01"
                />
              </div>

              {/* UOM */}
              <div>
                <label className="block text-sm font-medium text-gray-700">UOM *</label>
                <select
                  value={item.uom}
                  onChange={(e) => updateItem(index, 'uom', e.target.value)}
                  className="mt-1 w-full px-3 py-2 border rounded-md"
                >
                  <option value="">Select UOM</option>
                  {uoms.map((uom) => (
                    <option key={uom.value} value={uom.value}>
                      {uom.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Quantity *</label>
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border rounded-md"
                  min="1"
                  step="1"
                />
              </div>

              {/* Value Excl. ST */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Value Excl. ST</label>
                <input
                  type="text"
                  value={item.valueSalesExcludingST}
                  disabled
                  className="mt-1 w-full px-3 py-2 border rounded-md bg-gray-100"
                />
              </div>

              {/* Sales Tax Withheld */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Sales Tax Withheld</label>
                <input
                  type="text"
                  value={item.salesTaxWithheldAtSource}
                  disabled
                  className="mt-1 w-full px-3 py-2 border rounded-md bg-gray-100"
                />
              </div>

              {/* Sales Tax Applicable */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Sales Tax Applicable</label>
                <input
                  type="text"
                  value={item.salesTaxApplicable}
                  disabled
                  className="mt-1 w-full px-3 py-2 border rounded-md bg-gray-100"
                />
              </div>
            </div>

            {/* Further Details Toggle */}
            <button
              type="button"
              onClick={() => {
                const newOpen = [...furtherDetailsOpen];
                newOpen[index] = !newOpen[index];
                setFurtherDetailsOpen(newOpen);
              }}
              className="mt-2 px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 text-sm"
            >
              {furtherDetailsOpen[index] ? 'Hide Further Details' : 'Show Further Details'}
            </button>

            {furtherDetailsOpen[index] && (
              <div className="mt-2 p-3 border rounded bg-gray-50 space-y-2 text-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label>Fixed/Retail Price</label>
                  <input
                    type="number"
                    value={item.fixedNotifiedValueOrRetailPrice || ''}
                    onChange={(e) => updateItem(index, 'fixedNotifiedValueOrRetailPrice', Number(e.target.value) || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div>
                  <label>Extra Tax</label>
                  <input
                    type="number"
                    value={item.extraTax || ''}
                    onChange={(e) => updateItem(index, 'extraTax', Number(e.target.value) || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div>
                  <label>Further Tax</label>
                  <input
                    type="number"
                    value={item.furtherTax || ''}
                    onChange={(e) => updateItem(index, 'furtherTax', Number(e.target.value) || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div>
                  <label>SRO Schedule No.</label>
                  <input
                    type="text"
                    value={item.sroScheduleNo || ''}
                    onChange={(e) => updateItem(index, 'sroScheduleNo', e.target.value || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div>
                  <label>FED Payable</label>
                  <input
                    type="number"
                    value={item.fedPayable || ''}
                    onChange={(e) => updateItem(index, 'fedPayable', Number(e.target.value) || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div>
                  <label>Discount</label>
                  <input
                    type="number"
                    value={item.discount || ''}
                    onChange={(e) => updateItem(index, 'discount', Number(e.target.value) || undefined)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
                <div className="col-span-full">
                  <label>Sale Type</label>
                  <input
                    type="text"
                    value={item.saleType}
                    onChange={(e) => updateItem(index, 'saleType', e.target.value)}
                    className="mt-1 w-full px-2 py-1 border rounded"
                  />
                </div>
              </div>
            )}

            {/* Remove Button */}
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="absolute top-2 right-2 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
            >
              Remove
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={addItem}
        className="w-full py-2 border-2 border-dashed border-blue-500 text-blue-600 rounded-lg hover:bg-blue-50 transition"
      >
        + Add Item
      </button>
    </div>
  );
}
