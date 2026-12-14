import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Search, ShoppingBag, Star } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Category, PagedResponse, Product, ProductFilterFacets } from '../types';

export function CatalogPage() {
  const navigate = useNavigate();
  const { user, wishlistIds, showToast, refreshCartAndWishlist } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [facets, setFacets] = useState<ProductFilterFacets | null>(null);
  const [data, setData] = useState<PagedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [brand, setBrand] = useState('');
  const [frameShape, setFrameShape] = useState('');
  const [frameMaterial, setFrameMaterial] = useState('');
  const [lensType, setLensType] = useState('');
  const [gender, setGender] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);

  useEffect(() => {
    Promise.all([api.getCategories(), api.getFilterFacets()]).then(([cats, f]) => {
      setCategories(cats);
      setFacets(f);
    });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProducts({
        q: q || undefined,
        categorySlug: categorySlug || undefined,
        brand: brand || undefined,
        frameShape: frameShape || undefined,
        frameMaterial: frameMaterial || undefined,
        lensType: lensType || undefined,
        gender: gender || undefined,
        maxPrice: maxPrice || undefined,
        inStockOnly: inStockOnly || undefined,
        sortBy,
        sortDir,
        page,
        size: 16,
      })
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, categorySlug, brand, frameShape, frameMaterial, lensType, gender, maxPrice, inStockOnly, sortBy, sortDir, page]);

  const handleAddToCart = async (product: Product) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await api.addToCart(product.id, 1, 'STANDARD');
      await refreshCartAndWishlist();
      showToast(`Added ${product.name} to cart`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add to cart');
    }
  };

  const handleToggleWishlist = async (product: Product) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      if (wishlistIds.has(product.id)) {
        await api.removeFromWishlist(product.id);
        showToast('Removed from wishlist');
      } else {
        await api.addToWishlist(product.id);
        showToast('Saved to wishlist');
      }
      await refreshCartAndWishlist();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Wishlist update failed');
    }
  };

  const resetFilters = () => {
    setQ('');
    setCategorySlug('');
    setBrand('');
    setFrameShape('');
    setFrameMaterial('');
    setLensType('');
    setGender('');
    setMaxPrice('');
    setInStockOnly(false);
    setPage(0);
  };

  return (
    <div className="container">
      <section className="hero">
        <div>
          <h1>Precision Eyewear for Every Vision</h1>
          <p>
            Explore 520+ curated eyeglasses, polarized sunglasses, blue-light blockers, and smart frames
            crafted in titanium, acetate, and carbon fiber.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              setCategorySlug('sunglasses');
              setPage(0);
            }}
          >
            Shop Sunglasses
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
            onClick={() => {
              setCategorySlug('blue-light-glasses');
              setPage(0);
            }}
          >
            Blue Light Collection
          </button>
        </div>
      </section>

      <div className="catalog-layout">
        <aside className="card filter-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem' }}>Filters</strong>
            <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
              Reset
            </button>
          </div>

          <div className="filter-group">
            <label>Search</label>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#94a3b8' }} />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder="Brand, SKU, frame..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>

          <div className="filter-group">
            <label>Category</label>
            <select
              className="select"
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Brand</label>
            <select
              className="select"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Brands</option>
              {facets?.brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Frame Shape</label>
            <select
              className="select"
              value={frameShape}
              onChange={(e) => {
                setFrameShape(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Shapes</option>
              {facets?.frameShapes.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Material</label>
            <select
              className="select"
              value={frameMaterial}
              onChange={(e) => {
                setFrameMaterial(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Materials</option>
              {facets?.frameMaterials.map((m) => (
                <option key={m} value={m}>
                  {m.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Lens Type</label>
            <select
              className="select"
              value={lensType}
              onChange={(e) => {
                setLensType(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Lenses</option>
              {facets?.lensTypes.map((l) => (
                <option key={l} value={l}>
                  {l.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Gender</label>
            <select
              className="select"
              value={gender}
              onChange={(e) => {
                setGender(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All</option>
              {facets?.genders.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Max Price (INR)</label>
            <input
              type="number"
              className="input"
              placeholder="e.g. 5000"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(0);
              }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(0);
              }}
            />
            <span>In Stock Only</span>
          </label>
        </aside>

        <main>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              {data ? (
                <>
                  Showing <strong>{data.content.length}</strong> of <strong>{data.totalElements}</strong> frames
                </>
              ) : (
                'Loading eyewear catalogue...'
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                className="select"
                style={{ width: 170 }}
                value={`${sortBy}:${sortDir}`}
                onChange={(e) => {
                  const [sb, sd] = e.target.value.split(':');
                  setSortBy(sb);
                  setSortDir(sd);
                  setPage(0);
                }}
              >
                <option value="id:asc">Featured Order</option>
                <option value="price:asc">Price: Low to High</option>
                <option value="price:desc">Price: High to Low</option>
                <option value="rating:desc">Top Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading frames...
            </div>
          ) : data && data.content.length === 0 ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>
              <p style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>No eyewear matched your filters.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {data?.content.map((p) => (
                  <div key={p.id} className="card product-card">
                    <div className="product-img-wrap">
                      <Link to={`/products/${p.id}`} style={{ width: '100%', height: '100%' }}>
                        <img src={p.imageUrl} alt={p.name} loading="lazy" />
                      </Link>
                      <button
                        type="button"
                        className={`wishlist-fab ${wishlistIds.has(p.id) ? 'active' : ''}`}
                        onClick={() => handleToggleWishlist(p)}
                        title="Toggle wishlist"
                      >
                        <Heart size={16} fill={wishlistIds.has(p.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="product-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span className="pill">{p.brand}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.8rem', fontWeight: 600 }}>
                          <Star size={13} fill="#f59e0b" color="#f59e0b" />
                          {p.rating}
                        </span>
                      </div>

                      <Link to={`/products/${p.id}`} style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.3 }}>
                        {p.name}
                      </Link>

                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {p.frameShape.replace('_', ' ')} • {p.frameColor} • {p.frameSize}
                      </div>

                      <div className="price-row">
                        <span className="price-main">₹{p.effectivePrice.toLocaleString('en-IN')}</span>
                        {p.discountPrice && p.discountPrice < p.price && (
                          <span className="price-strike">₹{p.price.toLocaleString('en-IN')}</span>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                        <span className={`pill ${p.stockQuantity <= 5 ? 'pill-warning' : 'pill-success'}`}>
                          {p.stockQuantity > 0 ? `${p.stockQuantity} in stock` : 'Out of stock'}
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!p.inStock}
                          onClick={() => handleAddToCart(p)}
                        >
                          <ShoppingBag size={14} />
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {data && data.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 28 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Page <strong>{page + 1}</strong> of <strong>{data.totalPages}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={data.last}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
