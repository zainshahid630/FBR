// src/context/ReferenceDataProvider.tsx
'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

interface ReferenceData {
  provinces: { stateProvinceCode: string; stateProvinceDesc: string }[];
  docTypes: { docTypeId: number; docDescription: string }[];
  hsCodes: { hS_CODE: string; description: string }[];
  uoms: { uoM_ID: number; description: string }[];
  saleTypes: { ratE_ID: number; ratE_DESC: string; ratE_VALUE: number }[];
  scenarios: { value: string; label: string }[];
}

const ReferenceDataContext = createContext<ReferenceData | undefined>(undefined);

export function ReferenceDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ReferenceData>({
    provinces: [ { value: '1', label: 'PUNJAB' }],
    docTypes: [  { value: "Sales tax", label: "Sales tax" },],
    hsCodes: [],
     uoms : [
      { value: "MT", label: "MT" },
      { value: "Bill of lading", label: "Bill of lading" },
      { value: "SET", label: "SET" },
      { value: "KWH", label: "KWH" },
      { value: "40KG", label: "40KG" },
      { value: "Liter", label: "Liter" },
      { value: "SqY", label: "SqY" },
      { value: "Bag", label: "Bag" },
      { value: "KG", label: "KG" },
      { value: "MMBTU", label: "MMBTU" },
      { value: "Meter", label: "Meter" },
      { value: "Pcs", label: "Pcs" },
      { value: "Carat", label: "Carat" },
      { value: "Cubic Metre", label: "Cubic Metre" },
      { value: "Dozen", label: "Dozen" },
      { value: "Gram", label: "Gram" },
      { value: "Gallon", label: "Gallon" },
      { value: "Kilogram", label: "Kilogram" },
      { value: "Pound", label: "Pound" },
      { value: "Timber Logs", label: "Timber Logs" },
      { value: "Numbers, pieces, units", label: "Numbers, pieces, units" },
      { value: "Packs", label: "Packs" },
      { value: "Pair", label: "Pair" },
      { value: "Square Foot", label: "Square Foot" },
      { value: "Square Metre", label: "Square Metre" },
      { value: "Thousand Unit", label: "Thousand Unit" },
      { value: "Mega Watt", label: "Mega Watt" },
      { value: "Foot", label: "Foot" },
      { value: "Barrels", label: "Barrels" },
      { value: "NO", label: "NO" },
      { value: "Others", label: "Others" },
      { value: "1000 kWh", label: "1000 kWh" }
    ],
    
    saleTypes: [],
    scenarios: [
      { value: 'SN001', label: 'Goods at standard rate to registered buyers' },
      { value: 'SN002', label: 'Goods at standard rate to unregistered buyers' },
      { value: 'SN003', label: 'Sale of Steel (Melted and Re-Rolled)' },
      { value: 'SN004', label: 'Sale by Ship Breakers' },
      { value: 'SN005', label: 'Reduced rate sale' },
      { value: 'SN006', label: 'Exempt goods sale' },
      { value: 'SN007', label: 'Zero rated sale' },
      { value: 'SN008', label: 'Sale of 3rd schedule goods' },
      { value: 'SN009', label: 'Cotton Spinners purchase from Cotton Ginners' },
      { value: 'SN010', label: 'Mobile Operators adds Sale (Telecom Sector)' },
      { value: 'SN011', label: 'Toll Manufacturing sale by Steel sector' },
      { value: 'SN012', label: 'Sale of Petroleum products' },
      { value: 'SN013', label: 'Electricity Supply to Retailers' },
      { value: 'SN014', label: 'Sale of Gas to CNG stations' },
      { value: 'SN015', label: 'Sale of mobile phones' },
      { value: 'SN016', label: 'Processing / Conversion of Goods' },
      { value: 'SN017', label: 'Sale of Goods where FED is charged in ST mode' },
      { value: 'SN018', label: 'Sale of Services where FED is charged in ST mode' },
      { value: 'SN019', label: 'Sale of Services' },
      { value: 'SN020', label: 'Sale of Electric Vehicles' },
      { value: 'SN021', label: 'Sale of Cement /Concrete Block' },
      { value: 'SN022', label: 'Sale of Potassium Chlorate' },
      { value: 'SN023', label: 'Sale of CNG' },
      { value: 'SN024', label: 'Goods sold that are listed in SRO 297(1)/2023' },
      { value: 'SN025', label: 'Drugs sold at fixed ST rate' },
      { value: 'SN026', label: 'Sale to End Consumer by retailers (Standard)' },
      { value: 'SN027', label: 'Sale to End Consumer by retailers (3rd Schedule)' },
      { value: 'SN028', label: 'Sale to End Consumer by retailers (Reduced Rate)' },
    ],
  });

  useEffect(() => {
    async function fetchReferenceData() {
      try {
        // Fetch provinces
        const provincesRes = await fetch('https://gw.fbr.gov.pk/pdi/v1/provinces', {
          headers: { Authorization: '57e8fcf3-9445-3a9d-b5d8-c96e320413f5' },
        });
        const provinces = await provincesRes.json();

        // Fetch document types
        const docTypesRes = await fetch('https://gw.fbr.gov.pk/pdi/v1/doctypecode', {
          headers: { Authorization: '57e8fcf3-9445-3a9d-b5d8-c96e320413f5' },
        });
        const docTypes = await docTypesRes.json();

        // Fetch HS codes
        const hsCodesRes = await fetch('https://gw.fbr.gov.pk/pdi/v1/itemdesccode', {
          headers: { Authorization: '57e8fcf3-9445-3a9d-b5d8-c96e320413f5' },
        });
        const hsCodes = await hsCodesRes.json();

        // Fetch UOMs
        const uomsRes = await fetch('https://gw.fbr.gov.pk/pdi/v1/uom', {
          headers: { Authorization: '57e8fcf3-9445-3a9d-b5d8-c96e320413f5' },
        });
        const uoms = await uomsRes.json();

        // Fetch sale types
        const saleTypesRes = await fetch(
          'https://gw.fbr.gov.pk/pdi/v2/SaleTypeToRate?date=2025-10-27&transTypeId=18&originationSupplier=1',
          { headers: { Authorization: '57e8fcf3-9445-3a9d-b5d8-c96e320413f5' } }
        );
        const saleTypes = await saleTypesRes.json();

        setData((prev) => ({
          ...prev,
          provinces,
          docTypes,
          hsCodes,
          uoms,
          saleTypes,
        }));
      } catch (error) {
        console.error('Failed to fetch reference data:', error);
      }
    }
    // fetchReferenceData();
  }, []);

  return <ReferenceDataContext.Provider value={data}>{children}</ReferenceDataContext.Provider>;
}

export function useReferenceData() {
  const context = useContext(ReferenceDataContext);
  if (!context) {
    throw new Error('useReferenceData must be used within a ReferenceDataProvider');
  }
  return context;
}