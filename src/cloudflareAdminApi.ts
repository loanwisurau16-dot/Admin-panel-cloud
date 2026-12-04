import { getAdminToken, CLOUDFLARE_API_BASE } from './cloudflareAuth';

type JsonRecord = Record<string, unknown>;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  if (!token) throw new Error('Admin session expired. Please sign in again.');
  const response = await fetch(`${CLOUDFLARE_API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `Cloudflare API request failed (${response.status})`);
  }
  return payload as T;
}

const encode = (value: string) => encodeURIComponent(value);

export interface AdminDocumentResult<T = unknown> {
  success: boolean;
  path: string;
  value: T | null;
  exists: boolean;
}

export async function getAdminDocument<T = unknown>(path: string): Promise<T | null> {
  const result = await request<AdminDocumentResult<T>>(
    `/api/admin/documents?path=${encode(path)}`,
    { method: 'GET' }
  );
  return result.exists ? result.value : null;
}

export async function setAdminDocument(path: string, value: unknown): Promise<void> {
  await request('/api/admin/documents', {
    method: 'POST',
    body: JSON.stringify({ path, value, mode: 'set' }),
  });
}

export async function updateAdminDocument(path: string, value: JsonRecord): Promise<void> {
  await request('/api/admin/documents', {
    method: 'POST',
    body: JSON.stringify({ path, value, mode: 'update' }),
  });
}

export async function deleteAdminDocument(path: string): Promise<void> {
  await request('/api/admin/documents', {
    method: 'DELETE',
    body: JSON.stringify({ path }),
  });
}

export async function listAdminDocuments(prefix: 'admin/' | 'publicSettings'): Promise<Record<string, unknown>> {
  const result = await request<{ success: boolean; documents: Record<string, unknown> }>(
    `/api/admin/documents?prefix=${encode(prefix)}`,
    { method: 'GET' }
  );
  return result.documents || {};
}


export interface StoreApplicationRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  cuisine: string;
  address: string;
  upi_id: string;
  latitude: number;
  longitude: number;
  status: string;
  created_at: string;
  reviewed_at?: string | null;
}

export async function getStoreApplications(): Promise<StoreApplicationRecord[]> {
  const result = await request<{ success: boolean; applications?: StoreApplicationRecord[] }>(
    '/api/admin/store-applications',
    { method: 'GET' }
  );
  return result.applications || [];
}

export async function reviewStoreApplication(
  applicationId: string,
  decision: 'APPROVE' | 'REJECT'
): Promise<void> {
  await request('/api/admin/store-applications/review', {
    method: 'POST',
    body: JSON.stringify({ application_id: applicationId, decision }),
  });
}

export interface CustomerRefundRequestRecord {
  id: string;
  orderId?: string;
  customerId?: string;
  storeId?: string;
  amountPaise?: number;
  reason?: string;
  method?: string;
  note?: string;
  status?: string;
  createdAt?: number | string;
  adminNote?: string;
  reviewedAt?: number | string;
  reviewedBy?: string;
}

export interface AdminRefundDashboardData {
  success: boolean;
  refundRequests?: CustomerRefundRequestRecord[];
  customers?: Array<{ id: string; name?: string; phone?: string }>;
}

export async function getCustomerRefundDashboard(): Promise<AdminRefundDashboardData> {
  return request<AdminRefundDashboardData>('/api/admin/dashboard-data', { method: 'GET' });
}

export async function reviewCustomerRefund(
  refundId: string,
  approve: boolean,
  adminNote = ''
): Promise<void> {
  await adminAction('customer-refund-review', { refundId, approve, adminNote });
}

export async function adminAction<T = Record<string, unknown>>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  return request<T>('/api/admin/actions', {
    method: 'POST',
    body: JSON.stringify({ action, ...payload }),
  });
}
