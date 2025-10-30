// src/app/dashboard/products/page.tsx (Server Component)
"use client"
import React from 'react';
import DashboardShell from '@/components/DashboardShell';
import ProductForm from '@/components/ProductForm';
import ProductsList from '@/components/ProductsList';
// import { getUserFromRequest } from '@/lib/auth';
import { redirect } from 'next/navigation';
import UserDashboard from '@/components/UserDashboard';

export default async function ProductsCreatePage() {
//   const user = await getUserFromRequest();
//   if (!user) redirect('/login');

  return (
    <UserDashboard>
      <div className="mx-auto space-y-6">
        <h1 className="text-2xl font-semibold">Products</h1>

        <ProductForm onCreated={() => {  }} />

        {/* <ProductsList /> */}
      </div>
    </UserDashboard>
  );
}
