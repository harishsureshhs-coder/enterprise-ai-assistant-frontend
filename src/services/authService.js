export async function getCurrentUser() {

  const authMode =
    import.meta.env.VITE_AUTH_MODE ||
    "entra";


  const useDevelopmentUser =
    authMode === "local" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";


  // =====================================================
  // LOCAL / TEMPORARY DEV USER
  // =====================================================

  if (useDevelopmentUser) {

    console.warn(
      "Development authentication enabled."
    );


    return {
      id:
        "local-dev-user",

      name:
        "Local Developer",

      email:
        "local-dev@bosch.com",

      roles: [
        "app-users",
      ],

      authenticationType:
        "local-development",
    };
  }


  // =====================================================
  // AZURE / ENTRA ID
  // =====================================================

  try {

    const response =
      await fetch(
        "/.auth/me",
        {
          method:
            "GET",

          credentials:
            "include",

          headers: {
            Accept:
              "application/json",
          },
        }
      );


    if (!response.ok) {

      throw new Error(
        (
          "Unable to retrieve authenticated user. " +
          `Status: ${response.status}`
        )
      );
    }


    const data =
      await response.json();


    if (
      !Array.isArray(data) ||
      data.length === 0
    ) {

      throw new Error(
        "No authenticated Entra ID user was returned."
      );
    }


    const identity = data.find(item => item.provider_name === "aad") || data[0];

    // UI context only: backend must independently validate identity.
    const token = await getAccessToken();
    const segment = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(segment.padEnd(Math.ceil(segment.length / 4) * 4, "=")), ch => ch.charCodeAt(0))));
    const tenantId = payload.tid;
    const profileTenant = (identity.user_claims || []).find(c => ["tid", "http://schemas.microsoft.com/identity/claims/tenantid"].includes(c.typ))?.val;
    if (!payload.oid || !tenantId || (profileTenant && profileTenant !== tenantId)) {
      throw new Error("Required Entra identity claims unavailable or inconsistent.");
    }


    const claims =
      identity.user_claims || [];


    const getClaim =
      (...types) => {

        const claim =
          claims.find(
            (item) =>
              types.includes(
                item.typ
              )
          );


        return (
          claim?.val ||
          ""
        );
      };


    const name = payload.name || getClaim(
        "name",
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"
      ) ||
      identity.user_id ||
      "Authenticated User";


    const email =
      getClaim(
        "preferred_username",
        "email",
        "upn",
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn"
      ) ||
      payload.email || payload.preferred_username || payload.upn || "";


    const id = payload.oid;


    const roles =
      claims
        .filter(
          (claim) =>
            claim.typ ===
              "roles" ||
            claim.typ ===
              "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
        )
        .map(
          (claim) =>
            claim.val
        );


    return {
      id,
      name,
      email,
      roles,
      tenantId,
      authenticationType:
        "entra",
    };


  } catch (error) {

    console.error(
      "Unable to load authenticated Entra user:",
      error
    );


    return null;
  }
}

// Keep API tokens in memory; coalesce concurrent refresh requests.
let tokenCache = null;
let tokenRequest = null;

export async function getAccessToken(forceRefresh = false) {
  if (!forceRefresh && tokenCache && tokenCache.expiresAt > Date.now() + 60000) {
    return tokenCache.value;
  }
  if (tokenRequest) return tokenRequest;
  tokenRequest = (async () => {
    async function readToken() {
      const response = await fetch("/.auth/me", { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("Authentication session unavailable.");
      const identities = await response.json();
      const identity = identities.find(item => item.provider_name === "aad") || identities[0];
      const value = identity?.access_token;
      if (!value) throw new Error("API access token unavailable.");
      let expiresAt = Date.parse(identity.expires_on || "");
      try {
        const payload = JSON.parse(atob(value.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (payload.exp) expiresAt = payload.exp * 1000;
      } catch { /* Fall back to Easy Auth expiry metadata. */ }
      return { value, expiresAt: Number.isFinite(expiresAt) ? expiresAt : 0 };
    }
    let next = forceRefresh ? null : await readToken();
    if (!next || (next.expiresAt && next.expiresAt <= Date.now() + 60000)) {
      const refreshed = await fetch("/.auth/refresh", { credentials: "include", cache: "no-store" });
      if (!refreshed.ok) throw new Error("Session refresh failed. Please sign in again.");
      next = await readToken();
    }
    if (next.expiresAt && next.expiresAt <= Date.now()) throw new Error("Session expired. Please sign in again.");
    tokenCache = next;
    return next.value;
  })();
  try { return await tokenRequest; }
  finally { tokenRequest = null; }
}

export function refreshAccessToken() {
  return getAccessToken(true);
}
