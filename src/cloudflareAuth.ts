const API_BASE = "https://chutki-api.nurhussainpramanik15.workers.dev";
const TOKEN_KEY = "chutki_admin_jwt";
const AUTH_EVENT = "chutki-admin-auth-changed";

export interface CloudflareAdminUser {
  id: string;
  name?: string;
  email: string;
  role: string;
}

export async function cloudflareLogin(email: string, password: string): Promise<CloudflareAdminUser> {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success !== true || !data?.token) {
    throw new Error(data?.message || "Invalid Admin credentials.");
  }
  if (data?.user?.role !== "admin") {
    throw new Error("This account does not have Admin permission.");
  }
  sessionStorage.setItem(TOKEN_KEY, data.token);
  window.dispatchEvent(new Event(AUTH_EVENT));
  return data.user as CloudflareAdminUser;
}

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export async function verifyAdminSession(): Promise<CloudflareAdminUser | null> {
  const token = getAdminToken();
  if (!token) return null;
  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.success !== true || data?.user?.role !== "admin") {
      // Remove an expired/invalid token without dispatching another auth event.
      sessionStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return data.user as CloudflareAdminUser;
  } catch {
    // Network errors should not trigger a recursive auth-change event.
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

export function clearAdminSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function onAdminAuthChanged(callback: () => void): () => void {
  window.addEventListener(AUTH_EVENT, callback);
  return () => window.removeEventListener(AUTH_EVENT, callback);
}

export const CLOUDFLARE_API_BASE = API_BASE;
