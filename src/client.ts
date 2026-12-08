import { ProxyAgent, fetch as undiciFetch } from "undici";
const MIRRORS = (process.env.ONEXBET_MIRRORS || "https://1xbet.ng,https://1x001.com,https://1xbet.com").split(",").map((u) => u.trim().replace(/\/$/, "")).filter(Boolean);
let activeBaseUrl = MIRRORS[0];
const proxyDispatcher = process.env.HTTPS_PROXY ? new ProxyAgent(process.env.HTTPS_PROXY) : undefined;
export const SPORT_IDS: Record<string, number> = { football: 1, ice_hockey: 2, basketball: 3, tennis: 4, table_tennis: 10, efootball: 85 };
function buildHeaders(baseUrl: string, extra?: any): Record<string, string> {
  const h: Record<string, string> = { "User-Agent": "Mozilla/5.0 Chrome/134.0.0.0", Accept: "application/json", Origin: baseUrl, Referer: `${baseUrl}/en` };
  if (process.env.ONEXBET_COOKIE) h["Cookie"] = process.env.ONEXBET_COOKIE;
  if (extra) Object.assign(h, extra);
  return h;
}
export async function fetch1xBet<T>(path: string, options: any = {}): Promise<T> {
  let lastError: Error | null = null;
  for (const baseUrl of [activeBaseUrl, ...MIRRORS.filter((m) => m !== activeBaseUrl)]) {
    try {
      const res = await undiciFetch(`${baseUrl}${path}`, { ...options, dispatcher: proxyDispatcher, headers: buildHeaders(baseUrl, options.headers) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: any = await res.json();
      if (data?.Success === false) throw new Error(data.Error || "Rejected");
      activeBaseUrl = baseUrl;
      return data as T;
    } catch (e: any) { lastError = e; }
  }
  throw lastError || new Error("All mirrors failed");
}
export function getActiveMirror() { return activeBaseUrl; }
