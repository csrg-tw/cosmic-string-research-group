// Shared security baseline. Keep static _headers and dynamic responses in sync.
// The limiter is best-effort per isolate; it is not a distributed WAF.
export const SECURITY_HEADERS = Object.freeze({
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; connect-src 'self'; img-src 'self' data: https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; frame-src 'none'; form-action 'self'"
});
const hits = new Map();
const WINDOW_MS = 60000, LIMIT = 120, MAX_KEYS = 4096;
let sweepAt = 0;
export function rateLimited(request, now = Date.now()) {
  const url = new URL(request.url);
  const protectedPath = url.pathname.startsWith("/api/") || url.pathname === "/" || url.pathname === "/index.html";
  if (!protectedPath) return false;
  // Cloudflare sets this header. No persistent storage or logging of client addresses.
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) return false;
  if (now >= sweepAt || hits.size >= MAX_KEYS) {
    for (const [key, entry] of hits) if (entry.until <= now) hits.delete(key);
    sweepAt = now + WINDOW_MS;
  }
  const key = url.hostname + ":" + ip;
  let entry = hits.get(key);
  if (!entry || entry.until <= now) {
    if (hits.size >= MAX_KEYS && !hits.has(key)) return true;
    entry = {count:0, until:now+WINDOW_MS};
    hits.set(key,entry);
  }
  return ++entry.count > LIMIT;
}
export function secureResponse(response, request) {
  const headers = new Headers(response.headers);
  for (const [name,value] of Object.entries(SECURITY_HEADERS)) headers.set(name,value);
  if(new URL(request.url).pathname.startsWith("/api/")) headers.set("X-Robots-Tag","noindex");
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
export async function protect(context, handler) {
  if (rateLimited(context.request)) {
    const headers={"Cache-Control":"no-store","Retry-After":"60","Content-Type":"application/json; charset=utf-8"};
    return secureResponse(new Response(context.request.method==="HEAD"?null:JSON.stringify({error:"TOO_MANY_REQUESTS"}),{status:429,headers}),context.request);
  }
  return secureResponse(await handler(context),context.request);
}
