import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types';

export function OrdersPage() {
  const { showToast } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .getOrders()
      .then((res) => setOrders(res.content))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id: number) => {
    try {
      await api.cancelOrder(id);
      showToast('Order cancelled and stock restored');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order');
    }
  };

  return (
    <div className="container" style={{ padding: '28px 20px 60px' }}>
      <h1 style={{ margin: '0 0 20px' }}>My Orders</h1>
      {loading ? (
        <div className="card" style={{ padding: 32 }}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          You haven't placed any orders yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>{order.orderNumber}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(order.createdAt).toLocaleString()} • {order.shippingAddress}, {order.shippingCity}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className={`pill ${order.status === 'CANCELLED' ? 'pill-danger' : 'pill-accent'}`}>
                    {order.status}
                  </span>
                  <span className={`pill ${order.paymentStatus === 'PAID' ? 'pill-success' : 'pill-warning'}`}>
                    {order.paymentStatus}
                  </span>
                  <strong style={{ marginLeft: 8 }}>₹{order.totalAmount.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.88rem', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                {order.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{item.productName} × {item.quantity} ({item.selectedLensOption})</span>
                    <strong>₹{item.subtotal.toLocaleString('en-IN')}</strong>
                  </div>
                ))}
              </div>

              {order.status !== 'CANCELLED' && order.status !== 'SHIPPED' && order.status !== 'DELIVERED' && (
                <div style={{ marginTop: 12, textAlign: 'right' }}>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleCancel(order.id)}>
                    Cancel Order
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
