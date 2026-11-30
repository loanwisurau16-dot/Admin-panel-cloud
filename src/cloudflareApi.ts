import { getAdminToken, CLOUDFLARE_API_BASE } from './cloudflareAuth';

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface CloudflareDashboardStats {
  totalUsers: number;
  totalCustomers: number;
  totalRiders: number;
  totalStores: number;
  activeProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  paidRevenuePaise: number;
  pendingRiderEarningsPaise: number;
}

export interface CloudflareOrder {
  id: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  store_id: string | null;
  store_name: string | null;
  rider_id: string | null;
  rider_name: string | null;
  status: string;
  subtotal_paise: number;
  delivery_fee_paise: number;
  total_paise: number;
  payment_status: string;
  payment_method: string;
  created_at: string;
  updated_at: string;
  delivery_latitude: number | null;
  delivery_longitude: number | null;
  items?: CloudflareOrderItem[];
}

export interface CloudflareOrderItem {
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price_paise: number;
}

export interface CloudflareStore {
  id: string;
  owner_id: string | null;
  owner_name: string | null;
  owner_email: string | null;
  owner_phone: string | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  created_at: string;
}

export interface CloudflareProduct {
  id: string;
  store_id: string;
  store_name: string | null;
  name: string;
  description: string | null;
  price_paise: number;
  stock: number;
  image_key: string | null;
  active: number | boolean;
  created_at: string;
}

export interface CloudflarePerson {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  status: string;
  created_at: string;
  current_latitude?: number | null;
  current_longitude?: number | null;
}

async function adminGet<T>(path: string): Promise<T> {
  const token = getAdminToken();
  if (!token) throw new Error('Admin session missing. Please sign in again.');

  const response = await fetch(`${CLOUDFLARE_API_BASE}${path}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  const payload = await response.json().catch(() => null) as (T & { success?: boolean; message?: string }) | null;
  if (!response.ok || !payload || payload.success !== true) {
    throw new Error(payload?.message || `Cloudflare API request failed (${response.status}).`);
  }
  return payload;
}

export const cloudflareAdminApi = {
  dashboard: () => adminGet<{ success: true; stats: CloudflareDashboardStats }>('/api/admin/dashboard'),
  orders: (limit = 100) => adminGet<{ success: true; count: number; orders: CloudflareOrder[] }>(`/api/admin/orders?limit=${Math.min(100, Math.max(1, limit))}`),
  stores: () => adminGet<{ success: true; count: number; stores: CloudflareStore[] }>('/api/admin/stores'),
  products: () => adminGet<{ success: true; count: number; products: CloudflareProduct[] }>('/api/admin/products'),
  riders: () => adminGet<{ success: true; count: number; riders: CloudflarePerson[] }>('/api/admin/riders'),
  customers: () => adminGet<{ success: true; count: number; customers: CloudflarePerson[] }>('/api/admin/customers'),
};

// Explicit mapping helpers: D1 stores currency in paise; UI values are rupees.
export function mapCloudflareOrder(order: CloudflareOrder) {
  return {
    ...order,
    customerId: order.customer_id || '',
    customerName: order.customer_name || '',
    phone: order.customer_phone || '',
    storeId: order.store_id || '',
    storeName: order.store_name || '',
    riderId: order.rider_id || '',
    riderName: order.rider_name || '',
    subtotal: Number(order.subtotal_paise || 0) / 100,
    deliveryFee: Number(order.delivery_fee_paise || 0) / 100,
    totalAmount: Number(order.total_paise || 0) / 100,
    paymentMode: order.payment_method || '',
    paymentStatus: order.payment_status || '',
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items: (order.items || []).map((item) => ({
      productId: item.product_id || '',
      productName: item.product_name || '',
      quantity: Number(item.quantity || 0),
      price: Number(item.unit_price_paise || 0) / 100,
    })),
  };
}

export function mapCloudflareStore(store: CloudflareStore) {
  return {
    ...store,
    uid: store.owner_id || '',
    ownerId: store.owner_id || '',
    ownerName: store.owner_name || '',
    ownerEmail: store.owner_email || '',
    ownerPhone: store.owner_phone || '',
    isActive: store.status === 'active',
  };
}

export function mapCloudflareProduct(product: CloudflareProduct) {
  return {
    ...product,
    itemId: product.id,
    storeId: product.store_id,
    storeName: product.store_name || '',
    price: Number(product.price_paise || 0) / 100,
    isAvailable: product.active === 1 || product.active === true,
    adminApproved: product.active === 1 || product.active === true,
  };
}

export function mapCloudflarePerson(person: CloudflarePerson) {
  return {
    ...person,
    uid: person.id,
    isActive: person.status === 'active',
    currentLatitude: person.current_latitude ?? null,
    currentLongitude: person.current_longitude ?? null,
  };
}
