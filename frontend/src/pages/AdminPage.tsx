import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AdminDashboardStats, Category, Order, Product } from '../types';

const ORDER_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export function AdminPage() {
  const { showToast } = useAuth();
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<number, number>>({});

  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('Ray-Ban');
  const [newPrice, setNewPrice] = useState('3499');
  const [newStock, setNewStock] = useState('25');
  const [newCategoryId, setNewCategoryId] = useState<number>(1);

  const loadAll = async () => {
    const [st, prods, ords, cats] = await Promise.all([
      api.getAdminStats(),
      api.getAdminProducts(0, 25),
      api.getAdminOrders(0, 25),
      api.getCategories(),
    ]);
    setStats(st);
    setProducts(prods.content);
    setOrders(ords.content);
    setCategories(cats);
    if (cats.length > 0) setNewCategoryId(cats[0].id);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveStock = async (product: Product) => {
    const qty = stockDrafts[product.id] ?? product.stockQuantity;
    await api.updateProductStock(product.id, qty);
    showToast(`Updated stock for ${product.sku}`);
    loadAll();
  };

  const handleDeactivate = async (id: number) => {
    await api.deactivateProduct(id);
    showToast('Product deactivated');
    loadAll();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createProduct({
        sku: newSku,
        name: newName,
        brand: newBrand,
        description: `${newBrand} precision eyewear added via VisionCart Admin.`,
        price: Number(newPrice),
        stockQuantity: Number(newStock),
        categoryId: newCategoryId,
        frameShape: 'AVIATOR',
        frameMaterial: 'TITANIUM',
        frameColor: 'Brushed Gold',
        lensType: 'POLARIZED',
        gender: 'UNISEX',
        frameSize: 'MEDIUM',
        imageUrl: '/images/eyewear/aviator-gold.svg',
        active: true,
        featured: true,
      });
      setNewSku('');
      setNewName('');
      showToast('Product created');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create product');
    }
  };

  const handleOrderStatus = async (orderId: number, status: string) => {
    await api.updateOrderStatus(orderId, status);
    showToast('Order status updated');
    loadAll();
  };

  return (
    <div className="container" style={{ padding: '28px 20px 60px' }}>
      <h1 style={{ margin: '0 0 20px' }}>Admin Dashboard</h1>

      {stats && (
        <div className="stats-grid">
          <div className="card stat-card">
            <div className="stat-label">Active Products</div>
            <div className="stat-value">{stats.totalProducts}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Low Stock (&le;10)</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.lowStockProducts}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Customers</div>
            <div className="stat-value">{stats.totalCustomers}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Paid Revenue</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              ₹{Number(stats.totalRevenue || 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <button
          type="button"
          className={`btn ${tab === 'products' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('products')}
        >
          Products & Inventory
        </button>
        <button
          type="button"
          className={`btn ${tab === 'orders' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('orders')}
        >
          Order Management
        </button>
      </div>

      {tab === 'products' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form onSubmit={handleCreateProduct} className="card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 12px' }}>Add New Eyewear Product</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              <input className="input" placeholder="SKU (e.g. VC-NEW-01)" value={newSku} onChange={(e) => setNewSku(e.target.value)} required />
              <input className="input" placeholder="Product Name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              <input className="input" placeholder="Brand" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} required />
              <input type="number" className="input" placeholder="Price" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} required />
              <input type="number" className="input" placeholder="Stock" value={newStock} onChange={(e) => setNewStock(e.target.value)} required />
              <select className="select" value={newCategoryId} onChange={(e) => setNewCategoryId(Number(e.target.value))}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-accent">Create Product</button>
            </div>
          </form>

          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.sku}</code></td>
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.brand}</div>
                    </td>
                    <td>{p.categoryName}</td>
                    <td>₹{p.effectivePrice.toLocaleString('en-IN')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="number"
                          className="input"
                          style={{ width: 80, padding: '5px 8px' }}
                          value={stockDrafts[p.id] ?? p.stockQuantity}
                          onChange={(e) => setStockDrafts({ ...stockDrafts, [p.id]: Number(e.target.value) })}
                        />
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSaveStock(p)}>
                          Save
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`pill ${p.active ? 'pill-success' : 'pill-danger'}`}>
                        {p.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {p.active && (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeactivate(p.id)}>
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.orderNumber}</strong></td>
                  <td>{o.items.map((i) => `${i.productName} (${i.quantity})`).join(', ')}</td>
                  <td>₹{o.totalAmount.toLocaleString('en-IN')}</td>
                  <td><span className="pill">{o.paymentStatus}</span></td>
                  <td><span className="pill pill-accent">{o.status}</span></td>
                  <td>
                    <select
                      className="select"
                      style={{ width: 170 }}
                      value={o.status}
                      onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
