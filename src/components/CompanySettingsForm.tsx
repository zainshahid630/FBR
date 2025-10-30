'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

type Settings = {
  id?: number;
  company_id?: number;
  address?: string;
  ntn?: string;
  name?:string;
  gst?: string;
  business_name?:string;
  phone?: string;
  image_base64?: string | null;
  fbr_token?: string;
  whitelist_ips?: string[] | null;
};

export default function CompanySettingsForm({ initialData }: { initialData: Settings | null }) {
  const router = useRouter();
  const [form, setForm] = useState<Settings>({
    name : initialData?.name?? '',
    business_name : initialData?.business_name?? '',
    address: initialData?.address ?? '',
    ntn: initialData?.ntn ?? '',
    gst: initialData?.gst ?? '',
    phone: initialData?.phone ?? '',
    image_base64: initialData?.image_base64 ?? null,
    fbr_token: initialData?.fbr_token ?? '',
    whitelist_ips: initialData?.whitelist_ips ?? [],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function update<K extends keyof Settings>(k: K, v: any) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function handleImageFile(file?: File | null) {
    if (!file) {
      update('image_base64', null);
      return;
    }
    // convert to base64
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
    update('image_base64', dataUrl);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    setLoading(true);
    try {
      const payload = {
        name:form.name,
        business_name:form?.business_name,
        address: form.address,
        ntn: form.ntn,
        gst: form.gst,
        phone: form.phone,
        image_base64: form.image_base64,
        fbr_token: form.fbr_token,
        whitelist_ips: form.whitelist_ips ?? [],
      };

      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'Failed to save settings');
        setLoading(false);
        return;
      }

      setSuccess('Settings saved successfully');
      // Optionally refresh the page or router.refresh() if using next/cache
      // router.refresh();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Server error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-md shadow border space-y-4">
      {error && <div className="text-sm text-red-600">{error}</div>}
      {success && <div className="text-sm text-green-600">{success}</div>}
      
      <div>
          <label className="block text-sm font-medium text-gray-700">Name</label>
          <input type="text" value={form.name} onChange={(e) => update('name', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Buisness Name</label>
          <input type="text" value={form.business_name} onChange={(e) => update('business_name', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
        </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Address</label>
        <textarea value={form.address} onChange={(e) => update('address', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">NTN</label>
          <input type="text" value={form.ntn} onChange={(e) => update('ntn', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">GST</label>
          <input type="text" value={form.gst} onChange={(e) => update('gst', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <input type="text" value={form.phone} onChange={(e) => update('phone', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">FBR Token</label>
        <input type="text" value={form.fbr_token} onChange={(e) => update('fbr_token', e.target.value)} className="mt-1 w-full border rounded px-3 py-2" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Whitelist IPs (one per line)</label>
        <textarea
          value={(form.whitelist_ips || []).join('\n')}
          onChange={(e) => update('whitelist_ips', e.target.value.split('\n').map(s => s.trim()).filter(Boolean))}
          className="mt-1 w-full border rounded px-3 py-2"
          rows={4}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Company Image (optional)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            handleImageFile(f);
          }}
          className="mt-1"
        />
        {form.image_base64 ? (
          <div className="mt-3">
            <img src={form.image_base64} alt="preview" className="max-h-40 object-contain border rounded" />
            <div className="text-xs text-gray-500 mt-1">Preview of image being submitted.</div>
          </div>
        ) : null}
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60">
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
        <button type="button" onClick={() => {
          setForm({
            address: '',
            ntn: '',
            gst: '',
            phone: '',
            image_base64: null,
            fbr_token: '',
            whitelist_ips: [],
          });
          setError(null);
          setSuccess(null);
        }} className="px-4 py-2 border rounded">Reset</button>
      </div>
    </form>
  );
}
