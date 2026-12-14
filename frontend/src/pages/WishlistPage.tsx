import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { WishlistItem } from '../types';

export function WishlistPage() {
  const { showToast, refreshCartAndWishlist } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .getWishlist()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const moveToCart = async (productId: number) => {
    try {
      await api.addToCart(productId, 1, 'STANDARD');
      await api.removeFromWishlist(productId);
      await refreshCartAndWishlist();
      load();
      showToast('Moved to cart');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to move to cart');
    }
  };

  const remove = async (productId: number) => {
    await api.removeFromWishlist(productId);
    await refreshCartAndWishlist();
    load();
    showToast('Removed from wishlist');
  };

  return (
    <div className="container" style={{ padding: '28px 20px 60px' }}>
      <h1 style={{ margin: '0 0 20px' }}>My Wishlist</h1>
      {loading ? (
        <div className="card" style={{ padding: 32 }}>Loading wishlist...</div>
      ) : items.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Your wishlist is empty.</p>
          <Link to="/" className="btn btn-primary btn-sm">Explore Frames</Link>
        </div>
      ) : (
        <div className="products-grid">
          {items.map(({ id, product }) => (
            <div key={id} className="card product-card">
              <Link to={`/products/${product.id}`} className="product-img-wrap">
                <img src={product.imageUrl} alt={product.name} />
              </Link>
              <div className="product-body">
                <span className="pill">{product.brand}</span>
                <Link to={`/products/${product.id}`} style={{ fontWeight: 700 }}>{product.name}</Link>
                <div className="price-main">₹{product.effectivePrice.toLocaleString('en-IN')}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => moveToCart(product.id)}>
                    <ShoppingBag size={14} /> Move to Cart
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(product.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
