import { API_URL } from "../config/apiConfig";

let testToken = "";

export async function devApiFetch(url, options = {}) {
  const target = new URL(url, window.location.href);
  const backend = new URL(API_URL, window.location.href);
  const basePath = backend.pathname.replace(/\/+$/, "");
  const scoped = target.origin === backend.origin &&
    (target.pathname === basePath || target.pathname.startsWith(basePath + "/"));
  if (!scoped || target.protocol !== "https:") {
    return fetch(url, options);
  }

  const send = () => {
    const headers = new Headers(options.headers);
    if (testToken) headers.set("X-Dev-Test-Token", testToken);
    return fetch(url, { ...options, headers, redirect: "error" });
  };

  const response = await send();
  if (response.status !== 401) return response;
  const detail = await response.clone().json().catch(() => null);
  if (detail?.detail !== "Development test credential required") return response;

  testToken = window.prompt("Enter the development API test credential")?.trim() || "";
  if (!testToken) return response;
  const retry = await send();
  if (retry.status === 401) testToken = "";
  return retry;
}
