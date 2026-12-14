import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types';

type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayPaymentResponse) => void;
  modal: { ondismiss: () => void };
  theme: { color: string };
};

type RazorpayCheckout = { open: () => void };

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckout;
  }
}

async function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Razorpay Checkout'));
    document.body.appendChild(script);
  });
}

export function CartPage() {
  const navigate = useNavigate();
  const { cart, showToast, refreshCartAndWishlist } = useAuth();

  const [shippingAddress, setShippingAddress] = useState('42 MG Road, Indiranagar');
  const [shippingCity, setShippingCity] = useState('Bengaluru');
  const [shippingState, setShippingState] = useState('Karnataka');
  const [shippingPostalCode, setShippingPostalCode] = useState('560038');
  const [submitting, setSubmitting] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

  const handleQty = async (itemId: number, qty: number) => {
    if (qty < 1) return;
    try {
      await api.updateCartItem(itemId, qty);
      await refreshCartAndWishlist();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update quantity');
    }
  };

  const handleRemove = async (itemId: number) => {
    await api.removeCartItem(itemId);
    await refreshCartAndWishlist();
    showToast('Removed item');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const order = await api.checkout({
        shippingAddress,
        shippingCity,
        shippingState,
        shippingPostalCode,
      });
      await refreshCartAndWishlist();
      setPendingOrder(order);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayment = async () => {
    if (!pendingOrder) return;
    setSubmitting(true);
    try {
      if (!pendingOrder.razorpayKeyId) throw new Error('Razorpay is not configured');
      await loadRazorpayCheckout();
      if (!window.Razorpay) throw new Error('Razorpay Checkout did not initialize');

      const checkout = new window.Razorpay({
        key: pendingOrder.razorpayKeyId,
        amount: Math.round(pendingOrder.totalAmount * 100),
        currency: 'INR',
        name: 'VisionCart',
        description: `Order ${pendingOrder.orderNumber}`,
        order_id: pendingOrder.razorpayOrderId,
        theme: { color: '#0284c7' },
        modal: { ondismiss: () => setSubmitting(false) },
        handler: async (payment) => {
          try {
            await api.verifyPayment({
              razorpayOrderId: payment.razorpay_order_id,
              razorpayPaymentId: payment.razorpay_payment_id,
              razorpaySignature: payment.razorpay_signature,
            });
            showToast('Payment verified & order confirmed!');
            setPendingOrder(null);
            await refreshCartAndWishlist();
            navigate('/orders');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Payment verification failed');
          } finally {
            setSubmitting(false);
          }
        },
      });
      checkout.open();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start payment');
      setSubmitting(false);
    }
  };

  if (pendingOrder) {
    return (
      <div className="container" style={{ maxWidth: 520, padding: '40px 20px' }}>
        <div className="card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <CreditCard size={24} color="#0284c7" />
            <h2 style={{ margin: 0 }}>Secure Razorpay Checkout</h2>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Order <strong>{pendingOrder.orderNumber}</strong> created and inventory reserved.
            Complete your payment securely with Razorpay. VisionCart verifies the payment signature on the server.
          </p>
          <div style={{ background: 'var(--surface-muted)', padding: 14, borderRadius: 10, margin: '16px 0', fontSize: '0.88rem' }}>
            <div><strong>Razorpay Order ID:</strong> {pendingOrder.razorpayOrderId}</div>
            <div style={{ marginTop: 6 }}><strong>Amount Payable:</strong> ₹{pendingOrder.totalAmount.toLocaleString('en-IN')}</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-accent"
              style={{ flex: 1 }}
              disabled={submitting}
              onClick={handlePayment}
            >
              <ShieldCheck size={17} />
              {submitting ? 'Opening checkout...' : 'Pay securely with Razorpay'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/orders')}>
              Pay Later
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '28px 20px 60px' }}>
      <h1 style={{ margin: '0 0 20px' }}>Shopping Cart</h1>
      {cart.items.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Your cart is empty.</p>
          <Link to="/" className="btn btn-primary btn-sm">Browse Eyewear</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, alignItems: 'start' }}>
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cart.items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: 14,
                  alignItems: 'center',
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  style={{ width: 92, height: 72, objectFit: 'cover', borderRadius: 8, background: 'var(--surface-muted)' }}
                />
                <div style={{ flex: 1, minWidth: 180 }}>
                  <Link to={`/products/${item.productId}`} style={{ fontWeight: 700 }}>{item.productName}</Link>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {item.brand} • Lens: {item.selectedLensOption}
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 4 }}>₹{item.unitPrice.toLocaleString('en-IN')}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleQty(item.id, item.quantity - 1)}>-</button>
                  <strong style={{ minWidth: 22, textAlign: 'center' }}>{item.quantity}</strong>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleQty(item.id, item.quantity + 1)}>+</button>
                </div>
                <div style={{ minWidth: 90, textAlign: 'right', fontWeight: 800 }}>
                  ₹{item.subtotal.toLocaleString('en-IN')}
                </div>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemove(item.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCheckout} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Checkout & Shipping</h3>
            <input className="input" placeholder="Street Address" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />
            <input className="input" placeholder="City" value={shippingCity} onChange={(e) => setShippingCity(e.target.value)} required />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input className="input" placeholder="State" value={shippingState} onChange={(e) => setShippingState(e.target.value)} required />
              <input className="input" placeholder="PIN Code" value={shippingPostalCode} onChange={(e) => setShippingPostalCode(e.target.value)} required />
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', fontWeight: 800 }}>
              <span>Total ({cart.totalItems} items)</span>
              <span>₹{cart.totalAmount.toLocaleString('en-IN')}</span>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Reserving Stock...' : 'Proceed to Razorpay Checkout'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
