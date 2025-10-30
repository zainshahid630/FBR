import React from 'react';
import CustomerSelect from './CustomerSelect';

type Buyer = {
  customerId?: number;
  ntnCnic: string;
  businessName: string;
  province: string;
  address: string;
  registrationType: 'Registered' | 'Unregistered';
};

type Props = {
  buyer: Buyer;
  setBuyer: React.Dispatch<React.SetStateAction<Buyer>>;
};

export default function BuyerSection({ buyer, setBuyer }: Props) {
  return (
    <section>
      <h3 className="text-lg font-medium mb-3">Buyer Details</h3>
      <div className="">
        <div>
          <label className="block text-sm font-medium">
            Customer (Buyer NTN/CNIC)
          </label>
          <CustomerSelect
            value={buyer.customerId}
            onChange={(id, ntn, name,address) => {
              setBuyer((b) => ({
                ...b,
                customerId: id,
                ntnCnic: ntn,
                businessName: name,
                address: address,
              }));
            }}
          />
        </div>


        {/* <div>

          <label className="block text-sm font-medium">Buyer Address</label>
          <input
            type="text"
            className="mt-1 border px-2 py-1 w-full"
            value={buyer.address}
            onChange={(e) =>
              setBuyer((b) => ({ ...b, address: e.target.value }))
            }
            required
          />

        </div>

        <div>
          <label className="block text-sm font-medium">
            Buyer Registration Type
          </label>
          <select
            className="mt-1 border px-2 py-1 w-full"
            value={buyer.registrationType}
            onChange={(e) =>
              setBuyer((b) => ({
                ...b,
                registrationType: e.target.value as 'Registered' | 'Unregistered',
              }))
            }
            required
          >
            <option value="Registered">Registered</option>
            <option value="Unregistered">Unregistered</option>
          </select>
        </div> */}
      </div>
    </section>
  );
}