import type {
  AdminDashboardStats,
  AuthResponse,
  CartResponse,
  Category,
  Order,
  PagedResponse,
  Product,
  ProductFilterFacets,
  UserProfile,
  WishlistItem,
} from '../types';

const TOKEN_KEY = 'visioncart_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      message = err.message || message;
    } catch {
      // ignore non-json
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Auth
  register: (body: { fullName: string; email: string; password: string; phone?: string }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<UserProfile>('/api/auth/me'),

  // Catalog
  getCategories: () => request<Category[]>('/api/categories'),
  getFilterFacets: () => request<ProductFilterFacets>('/api/products/filters'),
  getProducts: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) qs.set(k, String(v));
    });
    return request<PagedResponse<Product>>(`/api/products?${qs.toString()}`);
  },
  getProduct: (id: number) => request<Product>(`/api/products/${id}`),

  // Cart
  getCart: () => request<CartResponse>('/api/cart'),
  addToCart: (productId: number, quantity = 1, selectedLensOption = 'STANDARD') =>
    request<CartResponse>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, selectedLensOption }),
    }),
  updateCartItem: (itemId: number, quantity: number) =>
    request<CartResponse>(`/api/cart/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (itemId: number) =>
    request<CartResponse>(`/api/cart/items/${itemId}`, { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => request<WishlistItem[]>('/api/wishlist'),
  addToWishlist: (productId: number) =>
    request<WishlistItem[]>(`/api/wishlist/${productId}`, { method: 'POST' }),
  removeFromWishlist: (productId: number) =>
    request<WishlistItem[]>(`/api/wishlist/${productId}`, { method: 'DELETE' }),

  // Orders & Razorpay
  checkout: (body: {
    shippingAddress: string;
    shippingCity: string;
    shippingState: string;
    shippingPostalCode: string;
  }) => request<Order>('/api/orders/checkout', { method: 'POST', body: JSON.stringify(body) }),
  verifyPayment: (body: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => request<Order>('/api/orders/verify-payment', { method: 'POST', body: JSON.stringify(body) }),
  getOrders: (page = 0, size = 20) => request<PagedResponse<Order>>(`/api/orders?page=${page}&size=${size}`),
  cancelOrder: (id: number) => request<Order>(`/api/orders/${id}/cancel`, { method: 'POST' }),

  // Admin
  getAdminStats: () => request<AdminDashboardStats>('/api/admin/dashboard/stats'),
  getAdminProducts: (page = 0, size = 20) =>
    request<PagedResponse<Product>>(`/api/admin/products?page=${page}&size=${size}`),
  createProduct: (body: Record<string, unknown>) =>
    request<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProductStock: (id: number, stockQuantity: number) =>
    request<Product>(`/api/admin/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stockQuantity }),
    }),
  deactivateProduct: (id: number) =>
    request<void>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  getAdminOrders: (page = 0, size = 20) =>
    request<PagedResponse<Order>>(`/api/admin/orders?page=${page}&size=${size}`),
  updateOrderStatus: (id: number, status: string) =>
    request<Order>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
