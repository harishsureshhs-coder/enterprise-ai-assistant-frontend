import { API_URL } from "../config/apiConfig";
import { getAccessToken } from "./authService";

export async function authenticatedFetch(url, options = {}) {
  const target = new URL(url, window.location.origin);
  const api = new URL(API_URL, window.location.origin);
  if (target.origin !== api.origin) throw new Error("Untrusted API origin.");
  const local = import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (local && import.meta.env.VITE_AUTH_MODE === "local") return fetch(url, options);
  const headers = new Headers(options.headers);
  headers.set("Authorization", "Bearer " + await getAccessToken());
  const response = await fetch(url, { ...options, headers });
  // Do not automatically replay mutations or uploads.
  if (response.status === 401 && ["GET", "HEAD"].includes((options.method || "GET").toUpperCase())) {
    headers.set("Authorization", "Bearer " + await getAccessToken(true));
    return fetch(url, { ...options, headers });
  }
  return response;
}
