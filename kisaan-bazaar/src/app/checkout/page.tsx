'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { INDIAN_STATES } from '@/lib/regions';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export default function CheckoutPage() {
  const { user, cart, clearCart } = useBazaar();
  const router = useRouter();

  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const [recipientName, setRecipientName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [state, setState] = useState(user?.state ?? INDIAN_STATES[0].state);
  const [district, setDistrict] = useState(user?.district ?? INDIAN_STATES[0].districts[0]);
  const [pincode, setPincode] = useState('');
  const [buyerNotes, setBuyerNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [sandboxStep, setSandboxStep] = useState<{
    orderId: string;
    paymentId: string;
    providerOrderId: string;
    amountInr: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subtotal = cart.reduce((s, c) => s + c.quantity * c.product.price_per_unit, 0);
  const hasIllustrativeItems = cart.some((item) => item.product.is_demo);
  const stateObj = INDIAN_STATES.find((s) => s.state === state) ?? INDIAN_STATES[0];

  if (!user) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Checkout</h1>
        <p className="text-sm text-slate-600">Sign in to complete your order.</p>
        <Link href="/auth" className="kb-btn-primary">Login / Register</Link>
      </div>
    );
  }

  if (hasIllustrativeItems) {
    return (
      <div className="kb-card mx-auto max-w-lg space-y-4 p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">Checkout is not available for these listings</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Your cart contains catalogue examples rather than active seller offers. You can browse the products, but no real order or payment can be created from these items.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/explore" className="kb-btn-primary">Continue Shopping</Link>
          <button type="button" onClick={clearCart} className="kb-btn-secondary">Clear Cart</button>
        </div>
      </div>
    );
  }

  if (cart.length === 0 && !sandboxStep) {
    return (
      <div className="kb-card mx-auto max-w-lg p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Your Cart is Empty</h1>
        <Link href="/explore" className="kb-btn-primary">Explore Products</Link>
      </div>
    );
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured || user.isDemoAccount) {
      setError(
        'Live checkout & server-side payment verification require Supabase credentials + SUPABASE_SERVICE_ROLE_KEY. See README for setup.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const checkoutRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fulfillmentType,
          deliveryAddress:
            fulfillmentType === 'delivery'
              ? { recipientName, phone, addressLine, district, state, pincode }
              : null,
          buyerNotes,
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
        }),
      });

      const checkoutJson = (await checkoutRes.json()) as {
        orderId?: string;
        totalAmount?: number;
        error?: string;
      };
      if (!checkoutRes.ok || !checkoutJson.orderId) {
        throw new Error(checkoutJson.error || 'Checkout failed.');
      }

      const payRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: checkoutJson.orderId }),
      });
      const payJson = (await payRes.json()) as {
        paymentId?: string;
        providerOrderId?: string;
        error?: string;
      };
      if (!payRes.ok || !payJson.paymentId || !payJson.providerOrderId) {
        throw new Error(payJson.error || 'Payment initialization failed.');
      }

      setSandboxStep({
        orderId: checkoutJson.orderId,
        paymentId: payJson.paymentId,
        providerOrderId: payJson.providerOrderId,
        amountInr: checkoutJson.totalAmount ?? subtotal,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxVerify = async (outcome: 'success' | 'failed') => {
    if (!sandboxStep) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: sandboxStep.paymentId,
          providerOrderId: sandboxStep.providerOrderId,
          simulateOutcome: outcome,
        }),
      });
      const json = (await res.json()) as { verified?: boolean; error?: string };
      if (!res.ok || !json.verified) {
        throw new Error(json.error || 'Sandbox payment failed.');
      }
      clearCart();
      router.push('/orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Checkout & Sandbox Payment</h1>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-bold">Payment Integration in Sandbox Test Mode</p>
          <p>
            No real money is charged, no card/UPI PINs are stored, and seller payouts remain disabled until business KYC and Razorpay Route / Cashfree Easy Split approval are completed.
          </p>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>}

      {sandboxStep ? (
        <div className="kb-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-brand-800">
            <CreditCard className="h-6 w-6" />
            <h2 className="text-xl font-bold">Sandbox Payment Gateway Verification</h2>
          </div>
          <p className="text-sm text-slate-600">
            Server-created Payment Order: <code className="font-bold">{sandboxStep.providerOrderId}</code> • Amount:{' '}
            <strong>₹{sandboxStep.amountInr.toLocaleString('en-IN')}</strong>
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSandboxVerify('success')}
              className="kb-btn-primary"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Simulate Sandbox Success</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSandboxVerify('failed')}
              className="kb-btn-secondary text-red-600"
            >
              Simulate Payment Failure
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateOrder} className="space-y-6">
          <section className="kb-card space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900">1. Pickup or Delivery</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`rounded-xl border p-3 text-left text-sm font-bold ${
                  fulfillmentType === 'pickup' ? 'border-brand-700 bg-brand-50 text-brand-900' : 'border-stone-200'
                }`}
              >
                Farm / Mandi Pickup
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`rounded-xl border p-3 text-left text-sm font-bold ${
                  fulfillmentType === 'delivery' ? 'border-brand-700 bg-brand-50 text-brand-900' : 'border-stone-200'
                }`}
              >
                Delivery (Where Supported)
              </button>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <input type="text" required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Recipient Name" className="kb-input" />
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact Mobile" className="kb-input" />
                <input type="text" required value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Address Line" className="kb-input sm:col-span-2" />
                <select value={state} onChange={(e) => { setState(e.target.value); const f = INDIAN_STATES.find((s) => s.state === e.target.value); if (f) setDistrict(f.districts[0]); }} className="kb-input">
                  {INDIAN_STATES.map((s) => <option key={s.state} value={s.state}>{s.state}</option>)}
                </select>
                <select value={district} onChange={(e) => setDistrict(e.target.value)} className="kb-input">
                  {stateObj.districts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input type="text" required value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="PIN Code" className="kb-input" />
              </div>
            )}

            <textarea
              rows={2}
              value={buyerNotes}
              onChange={(e) => setBuyerNotes(e.target.value)}
              placeholder="Notes for farmer (preferred pickup date/time, packaging request)..."
              className="kb-input"
            />
          </section>

          <section className="kb-card space-y-3 p-6">
            <h2 className="text-lg font-bold text-slate-900">2. Clear Price Breakdown</h2>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between"><span>Product Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>Delivery Charge</span><span>₹0 (Arranged directly / ₹0)</span></div>
              <div className="flex justify-between"><span>Platform Fee</span><span>₹0</span></div>
              <div className="flex justify-between"><span>Taxes</span><span>₹0 (Unprocessed agricultural produce / none added)</span></div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold">
                <span>Final Payable Amount</span>
                <span className="text-brand-800">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <button type="submit" disabled={submitting} className="kb-btn-primary w-full">
              <ShieldCheck className="h-4 w-4" />
              <span>{submitting ? 'Preparing Order...' : 'Confirm Order & Proceed to Sandbox Payment'}</span>
            </button>
          </section>
        </form>
      )}
    </div>
  );
}
