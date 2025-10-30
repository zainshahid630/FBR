import React from 'react';

type Seller = {
  ntnCnic: string;
  businessName: string;
  province: string;
  address: string;
};

type Props = {
  seller: Seller;
  setSeller: React.Dispatch<React.SetStateAction<Seller>>;
};

export default function SellerSection({ seller, setSeller }: Props) {
  return (
    <section>
      <h3 className="text-lg font-medium mb-3">Seller Details</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium">Seller NTN/CNIC</label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={seller.ntnCnic}
            onChange={(e) =>
              setSeller((s) => ({ ...s, ntnCnic: e.target.value }))
            }
            required
            disabled
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Seller Business Name</label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={seller.businessName}
            onChange={(e) =>
              setSeller((s) => ({ ...s, businessName: e.target.value }))
            }
            required
            disabled
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Seller Province</label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={seller.province}
            disabled
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Seller Address</label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={seller.address}
            onChange={(e) =>
              setSeller((s) => ({ ...s, address: e.target.value }))
            }
            required
            disabled
          />
        </div>
      </div>
    </section>
  );
}