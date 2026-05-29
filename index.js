const express = require("express");
const tls = require("tls");
const app = express();

app.get("/check/:site", (req, res) => {
  const site = req.params.site;

  const socket = tls.connect(443, site, { servername: site }, () => {
    const cert = socket.getPeerCertificate();
    socket.destroy();

    if (!cert || !cert.valid_to) {
      return res.status(500).json({ error: "Certificat inaccessible" });
    }

    const expiry = new Date(cert.valid_to);
    const now = new Date();
    const daysLeft = Math.floor((expiry - now) / (1000 * 60 * 60 * 24));

    res.json({
      site,
      daysLeft,
      expiry: expiry.toISOString().split("T")[0],
      issuer: cert.issuer?.O || "inconnu"
    });
  });

  socket.on("error", (err) => {
    res.status(500).json({ error: err.message });
  });

  socket.setTimeout(10000, () => {
    socket.destroy();
    res.status(500).json({ error: "Timeout" });
  });
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SSL Checker API running on port ${PORT}`));