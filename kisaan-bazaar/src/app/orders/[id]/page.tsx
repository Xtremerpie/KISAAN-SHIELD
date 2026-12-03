'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, MessageSquare, Send, Star } from 'lucide-react';
import { useBazaar } from '@/contexts/BazaarContext';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SellerOrderStatus, SellerSubOrder } from '@/lib/types';

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useBazaar();

  const [order, setOrder] = useState<SellerSubOrder | null>(null);
  const [sellerUserId, setSellerUserId] = useState<string>('');
  const [messages, setMessages] = useState<Array<{ id: string; sender_id: string; content: string; created_at: string }>>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [msgInput, setMsgInput] = useState('');

  // Refund & Review
  const [refundReason, setRefundReason] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrder = async () => {
    const supabase = createClient();
    if (!supabase || !isSupabaseConfigured || !user || !params.id) return;

    const { data } = await supabase
      .from('seller_orders')
      .select('*, order_items(*), order_status_history(*), seller_profiles(farmer_business_name, user_id)')
      .eq('id', params.id)
      .single();

    if (data) {
      const sp = data.seller_profiles as { farmer_business_name?: string; user_id?: string } | null;
      setSellerUserId(sp?.user_id ?? '');
      setOrder({
        ...(data as unknown as SellerSubOrder),
        seller_name: sp?.farmer_business_name ?? 'Farmer Seller',
        items: (data.order_items as SellerSubOrder['items']) ?? [],
        history: ((data.order_status_history as SellerSubOrder['history']) ?? []).sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
      });

      const { data: conv } = await supabase
        .from('conversations')
        .select('id')
        .eq('seller_order_id', data.id)
        .maybeSingle();

      if (conv) {
        setConversationId(conv.id);
        const { data: msgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: true });
        if (msgs) setMessages(msgs);
      }
    }
  };

  useEffect(() => {
    loadOrder();
  }, [user, params.id]);

  const handleStatusChange = async (status: SellerOrderStatus) => {
    if (!order) return;
    const res = await fetch(`/api/orders/${order.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback(json.error || 'Unable to update status.');
      return;
    }
    setFeedback(`Order status updated to ${status.replace(/_/g, ' ')}.`);
    loadOrder();
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !order || !msgInput.trim()) return;
    const supabase = createClient();
    if (!supabase) return;

    let convId = conversationId;
    if (!convId && sellerUserId) {
      const { data: created } = await supabase
        .from('conversations')
        .insert({
          seller_order_id: order.id,
          buyer_id: order.buyer_id,
          seller_user_id: sellerUserId,
        })
        .select('id')
        .single();
      convId = created?.id ?? null;
      setConversationId(convId);
    }
    if (!convId) return;

    await supabase.from('messages').insert({
      conversation_id: convId,
      sender_id: user.id,
      content: msgInput.trim(),
    });
    setMsgInput('');
    loadOrder();
  };

  const handleRequestRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    const res = await fetch('/api/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sellerOrderId: order.id, reason: refundReason }),
    });
    const json = (await res.json()) as { error?: string };
    setFeedback(res.ok ? 'Refund request submitted.' : json.error || 'Refund request failed.');
    setRefundReason('');
    loadOrder();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !order.items[0]?.product_id) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sellerOrderId: order.id,
        productId: order.items[0].product_id,
        rating,
        comment: reviewComment,
      }),
    });
    const json = (await res.json()) as { error?: string };
    setFeedback(res.ok ? 'Thank you! Your verified review has been published.' : json.error || 'Failed to submit review.');
    setReviewComment('');
  };

  if (!order) {
    return (
      <div className="kb-card p-8 text-center space-y-3">
        <p className="text-sm text-slate-600">Loading order details (or sign in as buyer/seller)...</p>
        <Link href="/orders" className="kb-btn-secondary">Back to Orders</Link>
      </div>
    );
  }

  const isSeller = user?.id === sellerUserId;
  const isBuyer = user?.id === order.buyer_id;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Orders
      </Link>

      {feedback && <div className="rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-900">{feedback}</div>}

      <div className="kb-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Order #{order.id.slice(0, 8)}</h1>
            <p className="text-xs text-slate-500">Seller: {order.seller_name}</p>
          </div>
          <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold uppercase text-brand-800">
            {order.status.replace(/_/g, ' ')}
          </span>
        </div>

        <ul className="divide-y divide-stone-100 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>{item.product_title} × {item.quantity} {item.unit}</span>
              <span className="font-bold">₹{Number(item.line_total).toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ul>

        <p className="text-right text-base font-extrabold text-brand-800">
          Total: ₹{Number(order.total_amount).toLocaleString('en-IN')}
        </p>

        {/* Authorized Lifecycle Controls */}
        <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-3">
          {isSeller && (
            <>
              {order.status === 'payment_confirmed' && (
                <button type="button" onClick={() => handleStatusChange('accepted_by_farmer')} className="kb-btn-primary py-2 text-xs">Accept Order</button>
              )}
              {order.status === 'accepted_by_farmer' && (
                <button type="button" onClick={() => handleStatusChange('preparing')} className="kb-btn-primary py-2 text-xs">Mark Preparing</button>
              )}
              {order.status === 'preparing' && (
                <>
                  <button type="button" onClick={() => handleStatusChange('ready_for_pickup')} className="kb-btn-primary py-2 text-xs">Ready for Pickup</button>
                  <button type="button" onClick={() => handleStatusChange('shipped')} className="kb-btn-secondary py-2 text-xs">Mark Shipped</button>
                </>
              )}
              {order.status === 'ready_for_pickup' && (
                <button type="button" onClick={() => handleStatusChange('completed')} className="kb-btn-primary py-2 text-xs">Mark Completed</button>
              )}
              {order.status === 'shipped' && (
                <button type="button" onClick={() => handleStatusChange('delivered')} className="kb-btn-primary py-2 text-xs">Mark Delivered</button>
              )}
            </>
          )}

          {isBuyer && ['order_placed', 'payment_pending', 'payment_confirmed', 'accepted_by_farmer'].includes(order.status) && (
            <button type="button" onClick={() => handleStatusChange('cancelled')} className="kb-btn-secondary py-2 text-xs text-red-600">
              Cancel Order
            </button>
          )}
          {isBuyer && order.status === 'delivered' && (
            <button type="button" onClick={() => handleStatusChange('completed')} className="kb-btn-primary py-2 text-xs">
              Confirm Receipt & Complete
            </button>
          )}
        </div>
      </div>

      {/* Timestamped Order History */}
      <section className="kb-card space-y-2 p-6">
        <h2 className="text-base font-bold text-slate-900">Order Timeline</h2>
        <ul className="space-y-2 text-xs">
          {order.history.map((h) => (
            <li key={h.id} className="flex justify-between rounded-lg bg-stone-50 p-2.5">
              <span className="font-bold uppercase text-brand-800">{h.status.replace(/_/g, ' ')}</span>
              <span className="text-slate-500">{new Date(h.created_at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Controlled Buyer-Seller Communication */}
      <section className="kb-card space-y-3 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <MessageSquare className="h-4 w-4 text-brand-700" /> Order Messages (Private to Buyer & Seller)
        </h2>
        <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl bg-stone-50 p-3 text-sm">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-500">No messages yet. Coordinate pickup or delivery here.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${m.sender_id === user?.id ? 'bg-brand-700 text-white' : 'bg-white border border-stone-200'}`}>
                  <p>{m.content}</p>
                </div>
              </div>
            ))
          )}
        </div>
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input type="text" value={msgInput} onChange={(e) => setMsgInput(e.target.value)} placeholder="Write message..." className="kb-input flex-1" />
          <button type="submit" className="kb-btn-primary py-2"><Send className="h-4 w-4" /></button>
        </form>
      </section>

      {/* Refund Request (Buyer) */}
      {isBuyer && !['cancelled', 'refunded', 'refund_pending'].includes(order.status) && (
        <form onSubmit={handleRequestRefund} className="kb-card space-y-3 p-6">
          <h2 className="text-base font-bold text-slate-900">Request Refund / Dispute</h2>
          <input type="text" required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Reason for refund request..." className="kb-input" />
          <button type="submit" className="kb-btn-secondary text-xs text-red-700">Submit Refund Request</button>
        </form>
      )}

      {/* Review Form (Only after Completed) */}
      {isBuyer && order.status === 'completed' && (
        <form onSubmit={handleSubmitReview} className="kb-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Star className="h-4 w-4 text-amber-500" /> Leave Verified Buyer Review
          </h2>
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="kb-input w-auto">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star(s)</option>)}
          </select>
          <textarea rows={2} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Share crop quality and experience..." className="kb-input" />
          <button type="submit" className="kb-btn-primary text-xs">Submit Review</button>
        </form>
      )}
    </div>
  );
}
