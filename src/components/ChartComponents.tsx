// src/components/ChartComponents.tsx
'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

interface ChartsProps {
  charts: any;
}

export function MonthlySalesChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data || []}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
        <Legend />
        <Line type="monotone" dataKey="revenue" stroke="#8884d8" name="Revenue" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PaymentStatusPie({ data }: { data: any[] }) {
  const formattedData = (data || []).map((item: any) => ({
    name: item.status,
    value: item.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={formattedData}
          cx="50%"
          cy="50%"
          outerRadius={80}
          dataKey="value"
          nameKey="name"
          label={({ name }) => name}
        >
          {formattedData.map((entry: any, index: number) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TopCustomersBar({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data || []} layout="vertical">
        <XAxis type="number" />
        <YAxis dataKey="name" type="category" width={120} />
        <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
        <Legend />
        <Bar dataKey="value" fill="#8884d8" name="Total Paid" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusBarChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data || []}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="value" fill="#82ca9d" name="Count" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TopProductsBar({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data || []}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
        <YAxis />
        <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
        <Bar dataKey="value" fill="#FF8042" name="Sales" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function DashboardCharts({ charts }: ChartsProps) {
  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">Monthly Sales</h3>
        <MonthlySalesChart data={charts?.monthlySales || []} />
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">Payment Status</h3>
        <PaymentStatusPie data={charts?.paymentStatus || []} />
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">Top Customers</h3>
        <TopCustomersBar data={charts?.topCustomers || []} />
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">FBR & Verified Status</h3>
        <StatusBarChart data={charts?.statusBar || []} />
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-4">Top Products</h3>
        <TopProductsBar data={charts?.topProducts || []} />
      </div>
    </div>
  );
}