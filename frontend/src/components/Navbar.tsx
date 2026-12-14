import { Link, NavLink } from 'react-router-dom';
import { Glasses, Heart, LayoutDashboard, LogOut, Package, ShoppingCart, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, cart, wishlistIds, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-badge">
            <Glasses size={20} />
          </span>
          <span>VisionCart</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" className="nav-link" end>
            Catalogue
          </NavLink>

          {user && (
            <>
              <NavLink to="/wishlist" className="nav-link">
                <Heart size={16} />
                <span>Wishlist</span>
                {wishlistIds.size > 0 && <span className="badge-count">{wishlistIds.size}</span>}
              </NavLink>

              <NavLink to="/cart" className="nav-link">
                <ShoppingCart size={16} />
                <span>Cart</span>
                {cart.totalItems > 0 && <span className="badge-count">{cart.totalItems}</span>}
              </NavLink>

              <NavLink to="/orders" className="nav-link">
                <Package size={16} />
                <span>Orders</span>
              </NavLink>

              {user.role === 'ADMIN' && (
                <NavLink to="/admin" className="nav-link">
                  <LayoutDashboard size={16} />
                  <span>Admin</span>
                </NavLink>
              )}

              <button type="button" onClick={logout} className="btn btn-outline btn-sm">
                <LogOut size={15} />
                <span>{user.fullName.split(' ')[0]}</span>
              </button>
            </>
          )}

          {!user && (
            <NavLink to="/auth" className="btn btn-primary btn-sm">
              <User size={15} />
              <span>Sign In</span>
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
