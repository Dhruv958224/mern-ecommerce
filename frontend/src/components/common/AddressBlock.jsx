export default function AddressBlock({ address }) {
  return (
    <div className="min-w-0 flex-1 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{address.fullName}</span>
        {address.addressType && (
          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-gray-600">
            {address.addressType}
          </span>
        )}
        {address.isDefault && (
          <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-brand-700">
            Default
          </span>
        )}
      </div>
      <p className="mt-1 text-gray-600">
        {address.line1}
        {address.line2 ? `, ${address.line2}` : ''}
      </p>
      <p className="text-gray-600">
        {address.city}, {address.state} - {address.postalCode}
      </p>
      <p className="mt-1 text-gray-600">Phone: {address.phone}</p>
    </div>
  );
}