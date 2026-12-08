const MIRRORS = (process.env.ONEXBET_MIRRORS || "https://1xbet.ng,https://1x001.com,https://1xbet.com").split(",").map((u) => u.trim().replace(/\/$/, "")).filter(Boolean);
let activeBaseUrl = MIRRORS[0];
export const PORT_IDS: Record<string, number> = { football: 1, ice_hockey: 2, basketball: 3, tennis: 4, table_tennis: 10, efootball: 85 };
export const SPORT_IDS = PORT_IDS;
function buildHeaders(baseUrl: string, extra?: HeadersInit): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Origin": baseUrl,
    "Referer": `${baseUrl}/en`,
    "X-Requested-With": "XMLHttpRequest"
  };
  if (process.env.ONEXBET_COOKIE) headers["Cookie"] = process.env.ONEXBET_COOKIE;
  if (extra) Object.assign(headers, extra);
  return headers;
}
export async function fetch1xBet<T>(path: string, options: RequestInit = {}): Promise<T> {
  const orderedMirrors = [activeBaseUrl, ...MIRRORS.filter((m) => m !== activeBaseUrl)];
  let lastError: Error | null = null;
  for (const baseUrl of orderedMirrors) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`${baseUrl}d{path}`, { ...options, signal: controller.signal, headers: buildHeaders(baseUrl, options.headers) });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`HTTP ${res.status} on ${baseUrl}`);
      const text = await res.text();
      if (text.trim().startsWith("<!DOCTYPE") || text.includes("cf-browser-verification")) {
        throw new Error(`Cloudflare challenge on ${baseUrl}`);
      }
      const data = JSON.parse(text);
      if (data && data.Success === false) throw new Error(`1xBet API Error: ${data.Error || "Rejected"}`);
      activeBaseUrl = baseUrl;
      return data as T;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError || new Error("All 1xBet mirrors failed.");
}
export function getActiveMirror(): string { return activeBaseUrl; }
