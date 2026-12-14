const nodemailer = require("nodemailer");

const FIELDS = [
  ["first_name", "First name", 80],
  ["last_name", "Last name", 80],
  ["phone", "Phone", 40],
  ["email", "Email", 160],
  ["service", "Service", 80],
  ["town_or_zip", "Town or ZIP", 80],
  ["project_details", "Project details", 5000],
];
const EMAIL_PATTERN = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function serviceName(id) {
  return id.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return Object.fromEntries(new URLSearchParams(req.body));
    }
  }
  return {};
}

function wantsJson(req) {
  return String(req.headers.accept || "").includes("application/json");
}

function reply(req, res, status, message) {
  if (wantsJson(req)) {
    res.status(status).json({ success: status < 400, message });
    return;
  }
  // Browsers without JavaScript post the form directly; send them back to the contact page.
  res.writeHead(303, { Location: `/contact/?sent=${status < 400 ? "1" : "0"}` });
  res.end();
}

function createTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: SMTP_SECURE ? SMTP_SECURE === "true" : port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ success: false, message: "Method not allowed." });
    return;
  }

  const body = readBody(req);

  // Spam bots fill the hidden field; accept silently and send nothing.
  if (String(body._honey || "").trim()) {
    reply(req, res, 200, "Request received.");
    return;
  }

  const data = {};
  for (const [name, , max] of FIELDS) {
    const value = String(body[name] ?? "").trim();
    if (!value || value.length > max) {
      reply(req, res, 400, "Please complete every field.");
      return;
    }
    data[name] = value;
  }
  if (!EMAIL_PATTERN.test(data.email)) {
    reply(req, res, 400, "Please enter a valid email address.");
    return;
  }
  data.service = serviceName(data.service);

  const transport = createTransport();
  if (!transport) {
    console.error("Contact form: SMTP_HOST, SMTP_USER and SMTP_PASS must be set.");
    reply(req, res, 500, "The email service is not configured.");
    return;
  }

  const to = process.env.CONTACT_TO || "info@menendezlandscapingnj.com";
  const from = process.env.SMTP_FROM || `"Menendez Landscaping Website" <${process.env.SMTP_USER}>`;
  const name = `${data.first_name} ${data.last_name}`;
  const rows = FIELDS.map(([key, label]) => [label, data[key]]);

  try {
    await transport.sendMail({
      from,
      to,
      replyTo: { name, address: data.email },
      subject: `New estimate request: ${data.service} - ${name}`,
      text: rows.map(([label, value]) => `${label}: ${value}`).join("\n"),
      html: `<h2 style="font-family:Arial,sans-serif">New estimate request</h2><table style="font-family:Arial,sans-serif;border-collapse:collapse">${rows
        .map(([label, value]) => `<tr><th style="text-align:left;vertical-align:top;padding:6px 12px 6px 0">${label}</th><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`)
        .join("")}</table><p style="font-family:Arial,sans-serif;color:#666">Sent from the contact form at menendezlandscapingnj.com. Reply to this email to answer the customer.</p>`,
    });
  } catch (error) {
    console.error("Contact form: SMTP send failed", error);
    reply(req, res, 502, "The email could not be sent.");
    return;
  }

  reply(req, res, 200, "Request received.");
};
