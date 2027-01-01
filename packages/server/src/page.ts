import type { IncomingHttpHeaders } from "node:http";

/**
 * Vult in index.html het webadres in waarop de site bezocht wordt. Apps als
 * WhatsApp tonen het voorbeeldplaatje van een link alleen met een volledig adres.
 */
export function withOrigin(html: string, headers: IncomingHttpHeaders): string {
  const host = headers.host ?? "";
  const proto = String(headers["x-forwarded-proto"] ?? "").split(",")[0].trim();
  // De host komt van de bezoeker: alleen een gewone naam of IP (met poort) mag.
  const origin = /^[a-z0-9.-]+(:\d+)?$/i.test(host)
    ? `${proto === "https" ? "https" : "http"}://${host}`
    : "";
  return html.replaceAll("__ORIGIN__", origin);
}
