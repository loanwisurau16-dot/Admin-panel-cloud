const API_BASE = "https://chutki-api.nurhussainpramanik15.workers.dev";
const TOKEN_KEY = "chutki_admin_jwt";
const AUTH_EVENT = "chutki-admin-auth-changed";

export interface CloudflareAdminUser {
  id: string;
  name?: string;
  email: string;
  role: string;
}

export class CloudflareAuthError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly kind: "network" | "http" = "http"
  ) {
    super(message);
    this.name = "CloudflareAuthError";
  }
}

export async function cloudflareLogin(email: string, password: string): Promise<CloudflareAdminUser> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });
  } catch {
    throw new CloudflareAuthError(
      "Admin server cannot be reached right now. Cloudflare D1 has hit its daily read limit; retry after the quota resets. Your password was not counted as a failed attempt.",
      undefined,
      "network"
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success !== true || !data?.token) {
    const message = data?.message || (
      response.status >= 500
        ? "Admin service is temporarily unavailable. Your password was not counted as a failed attempt."
        : "Invalid Admin credentials."
    );
    throw new CloudflareAuthError(message, response.status, "http");
  }
  if (data?.user?.role !== "admin") {
    throw new CloudflareAuthError("This account does not have Admin permission.", 403, "http");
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

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // A temporary network failure must not erase a still-valid saved session.
    throw new CloudflareAuthError(
      "Admin service is temporarily unreachable. Your saved session was kept; retry when the backend is available.",
      undefined,
      "network"
    );
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) {
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
  if (!response.ok || data?.success !== true) {
    // Keep the token on server errors (including the D1 daily row-read limit).
    throw new CloudflareAuthError(
      data?.message || "Admin session could not be checked because the backend is temporarily unavailable.",
      response.status,
      "http"
    );
  }
  if (data?.user?.role !== "admin") {
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return data.user as CloudflareAdminUser;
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
