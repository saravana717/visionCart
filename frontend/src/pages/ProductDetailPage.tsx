import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, ShoppingBag, Star } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../types';

const LENS_OPTIONS = ['STANDARD', 'BLUE_LIGHT_COATING', 'ANTI_GLARE', 'PHOTOCHROMIC', 'PRESCRIPTION_SINGLE'];

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, wishlistIds, showToast, refreshCartAndWishlist } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImg, setSelectedImg] = useState('');
  const [lensOption, setLensOption] = useState('STANDARD');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getProduct(Number(id))
      .then((p) => {
        setProduct(p);
        setSelectedImg(p.imageUrl);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '40px 20px' }}>
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '40px 20px' }}>
        Product not found. <Link to="/">Back to catalogue</Link>
      </div>
    );
  }

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await api.addToCart(product.id, quantity, lensOption);
      await refreshCartAndWishlist();
      showToast('Added to cart');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart');
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (wishlistIds.has(product.id)) {
      await api.removeFromWishlist(product.id);
      showToast('Removed from wishlist');
    } else {
      await api.addToWishlist(product.id);
      showToast('Saved to wishlist');
    }
    await refreshCartAndWishlist();
  };

  return (
    <div className="container" style={{ padding: '24px 20px 60px' }}>
      <Link to="/" className="btn btn-outline btn-sm" style={{ marginBottom: 20 }}>
        <ArrowLeft size={15} /> Back to Catalogue
      </Link>

      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 32,
          padding: 28,
        }}
      >
        <div>
          <div style={{ background: 'var(--surface-muted)', borderRadius: 12, overflow: 'hidden', aspectRatio: '5/4' }}>
            <img src={selectedImg || product.imageUrl} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {product.galleryImages.map((img) => (
              <button
                key={img}
                type="button"
                onClick={() => setSelectedImg(img)}
                style={{
                  width: 76,
                  height: 60,
                  padding: 0,
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: selectedImg === img ? '2px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="pill pill-accent">{product.categoryName}</span>
            <span className="pill">{product.brand}</span>
            <span className="pill">SKU: {product.sku}</span>
          </div>

          <h1 style={{ margin: 0, fontSize: '1.75rem' }}>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star size={16} fill="#f59e0b" color="#f59e0b" />
            <strong>{product.rating}</strong>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>({product.reviewCount} reviews)</span>
          </div>

          <div className="price-row" style={{ marginTop: 4 }}>
            <span style={{ fontSize: '1.65rem', fontWeight: 800 }}>
              ₹{product.effectivePrice.toLocaleString('en-IN')}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="price-strike">₹{product.price.toLocaleString('en-IN')}</span>
            )}
          </div>

          <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.6 }}>{product.description}</p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 10,
              padding: 14,
              background: 'var(--surface-muted)',
              borderRadius: 10,
              fontSize: '0.85rem',
            }}
          >
            <div><strong>Shape:</strong> {product.frameShape.replace('_', ' ')}</div>
            <div><strong>Material:</strong> {product.frameMaterial.replace('_', ' ')}</div>
            <div><strong>Color:</strong> {product.frameColor}</div>
            <div><strong>Lens:</strong> {product.lensType.replace('_', ' ')}</div>
            <div><strong>Gender:</strong> {product.gender}</div>
            <div><strong>Size:</strong> {product.frameSize}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
                Lens Option
              </label>
              <select className="select" value={lensOption} onChange={(e) => setLensOption(e.target.value)}>
                {LENS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, product.stockQuantity)}
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={!product.inStock}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={18} />
              {product.inStock ? 'Add to Cart' : 'Out of Stock'}
            </button>
            <button type="button" className="btn btn-outline" onClick={handleWishlist}>
              <Heart size={18} fill={wishlistIds.has(product.id) ? '#dc2626' : 'none'} color={wishlistIds.has(product.id) ? '#dc2626' : 'currentColor'} />
              {wishlistIds.has(product.id) ? 'Saved' : 'Wishlist'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
