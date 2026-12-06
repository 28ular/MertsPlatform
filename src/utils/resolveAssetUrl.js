const defaultApiUrl = "https://166.0.28.165.sslip.io/api/v1";
export const apiUrl = import.meta.env.VITE_API_URL || defaultApiUrl;

export function resolveAssetUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const path = value.trim();
  try {
    const url = new URL(path, new URL(apiUrl, window.location.origin).origin);
    return ["https:", "http:", "data:", "blob:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export function isAssetUrl(value) {
  return typeof value === "string" && /^(https?:|data:|blob:|\/)/i.test(value.trim());
}
