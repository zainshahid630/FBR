'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';

interface Customer {
  id: number;
  ntn: string;
  name: string;
  address: string;
}

interface CustomerSelectProps {
  value?: number;
  onChange: (id: number, ntn: string, name: string, address: string) => void;
}

export default function CustomerSelect({ value, onChange }: CustomerSelectProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [ntnCnic, setNtnCnic] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch customers
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await fetch('/api/customers');
        const data = await res.json();
        setCustomers(data.customers || []);
      } catch (e) {
        setError('Failed to fetch customers');
      }
    };
    fetchCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    if (!searchTerm) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.ntn.includes(searchTerm)
    );
  }, [customers, searchTerm]);

  const handleSelect = (customer: Customer | null) => {
    if (customer) {
      setNtnCnic(customer.ntn);
      setName(customer.name);
      setAddress(customer.address);
      setSearchTerm(`${customer.name} (${customer.ntn})`);
      onChange(customer.id, customer.ntn, customer.name, customer.address);
      setIsManual(false);
    } else {
      setIsManual(true);
      setSearchTerm('');
      setNtnCnic('');
      setName('');
      setAddress('');
      onChange(0, '', '', '');
    }
    setIsOpen(false);
  };

  const handleManualChange = () => {
    onChange('0', ntnCnic, name, address);
  };

  // Sync initial value
  useEffect(() => {
    if (value && customers.length > 0) {
      const selected = customers.find((c) => c.id === value);
      if (selected) {
        setSearchTerm(`${selected.name} (${selected.ntn})`);
        setNtnCnic(selected.ntn);
        setName(selected.name);
        setAddress(selected.address);
        setIsManual(false);
      }
    }
  }, [value, customers]);

  return (
    <div className="space-y-3 relative">
      {/* Searchable Dropdown */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search customer by name or NTN..."
          className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
            setIsManual(true);
          }}
          onFocus={() => setIsOpen(true)}
        />

        {isOpen && (
          <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => handleSelect(customer)}
                >
                  <div className="font-medium">{customer.name}</div>
                  <div className="text-sm text-gray-600">
                    NTN: {customer.ntn} | {customer.address}
                  </div>
                </div>
              ))
            ) : searchTerm ? (
              <div className="px-3 py-2 text-gray-500 italic">
                No customer found. Enter details below.
              </div>
            ) : (
              <div className="px-3 py-2 text-gray-500">Type to search...</div>
            )}

            {/* Add New Customer Option */}
            {searchTerm && filteredCustomers.length === 0 && (
              <div
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 cursor-pointer font-medium text-blue-700 border-t"
                onClick={() =>{   handleSelect(null);   onChange(0,'','','');  }}
              >
                + Add New Customer
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual Input Fields */}
      {/* {(isManual || (!value && !searchTerm)) && ( */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="NTN / CNIC *"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={ntnCnic}
            onChange={(e) => {
              setNtnCnic(e.target.value);
              handleManualChange();
            }}
          />
          <input
            type="text"
            placeholder="Business / Person Name *"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              handleManualChange();
            }}
          />
          <input
            type="text"
            placeholder="Address"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              handleManualChange();
            }}
          />
        </div>
      {/* )} */}

      {/* Error Display */}
      {error && <div className="text-sm text-red-600">{error}</div>}

      {/* Click outside to close */}
      {isOpen && <div className="fixed inset-0 z-0" onClick={() => setIsOpen(false)} />}
    </div>
  );
}