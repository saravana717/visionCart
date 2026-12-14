export type Role = 'CUSTOMER' | 'ADMIN';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserProfile;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  effectivePrice: number;
  stockQuantity: number;
  inStock: boolean;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  frameShape: string;
  frameMaterial: string;
  frameColor: string;
  lensType: string;
  gender: string;
  frameSize: string;
  imageUrl: string;
  galleryImages: string[];
  rating: number;
  reviewCount: number;
  active: boolean;
  featured: boolean;
  createdAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface ProductFilterFacets {
  brands: string[];
  colors: string[];
  frameShapes: string[];
  frameMaterials: string[];
  lensTypes: string[];
  genders: string[];
  frameSizes: string[];
}

export interface CartItem {
  id: number;
  productId: number;
  sku: string;
  productName: string;
  brand: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  selectedLensOption: string;
  availableStock: number;
}

export interface CartResponse {
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
}

export interface WishlistItem {
  id: number;
  product: Product;
  addedAt: string;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  selectedLensOption: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  razorpayPaymentId?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardStats {
  totalProducts: number;
  lowStockProducts: number;
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: Record<string, number>;
}
