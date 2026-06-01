import { serve } from "https://deno.land/std@0.208.0/http/server.ts";

serve(async (req) => {
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === "/health") {
    return new Response(JSON.stringify({ status: "ok" }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  const match = path.match(/^\/check\/(.+)$/);
  if (!match) {
    return new Response(JSON.stringify({ error: "Route introuvable" }), {
      status: 404,
      headers: { "Content-Type": "application/json" }
    });
  }

  const site = match[1];

  try {
    const conn = await Deno.connectTls({ hostname: site, port: 443 });
    const cert = conn.peerCertificate();
    conn.close();

    if (!cert || !cert.validTo) throw new Error("Certificat inaccessible");

    const expiry = new Date(cert.validTo);
    const now = new Date();
    const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const issuer = cert.issuer?.O || cert.issuer?.CN || "Inconnu";

    return new Response(JSON.stringify({
      site,
      daysLeft: daysLeft < 0 ? 0 : daysLeft,
      expiry: expiry.toISOString().split("T")[0],
      issuer
    }), { headers: { "Content-Type": "application/json" } });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}, { port: 8000 });