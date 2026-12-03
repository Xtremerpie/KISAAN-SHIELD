export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Help, Support & Marketplace Policies</h1>
        <p className="mt-1 text-sm text-slate-600">
          Clear rules protecting farmers and buyers on KISAAN BAZAAR.
        </p>
      </div>

      <section id="seller-rules" className="kb-card space-y-2 p-6">
        <h2 className="text-lg font-bold text-slate-900">Seller Rules & Verification</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Farmers must list accurate crop varieties, quantities, moisture/grade details, and authentic photographs.</li>
          <li>Organic certification claims are never displayed as certified unless verified evidence is attached.</li>
          <li>Private home addresses and banking details are never exposed publicly.</li>
        </ul>
      </section>

      <section id="refunds" className="kb-card space-y-2 p-6">
        <h2 className="text-lg font-bold text-slate-900">Cancellation & Refund Policy</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Buyers may cancel an order before the farmer marks it as Shipped / Ready for Pickup.</li>
          <li>Disputed or damaged orders can be submitted for refund review through the Order Detail page.</li>
          <li>While in Sandbox Test Mode, no real money is collected or transferred.</li>
        </ul>
      </section>

      <section id="privacy" className="kb-card space-y-2 p-6">
        <h2 className="text-lg font-bold text-slate-900">Privacy Policy</h2>
        <p className="text-sm text-slate-700">
          Buyer delivery addresses, mobile numbers, and private order chats are protected by PostgreSQL Row Level Security (RLS) and are accessible only to authorized participants and platform administrators when investigating disputes.
        </p>
      </section>

      <section id="terms" className="kb-card space-y-2 p-6">
        <h2 className="text-lg font-bold text-slate-900">Terms & Regulatory Notice</h2>
        <p className="text-sm text-slate-700">
          Before real-money public launch, marketplace operations must undergo legal review under applicable Indian e-commerce, GST, APMC agricultural trade, consumer protection, and RBI payment-aggregator/split-settlement regulations.
        </p>
      </section>
    </div>
  );
}
