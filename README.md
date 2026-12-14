# Menendez Landscaping website

Install frontend dependencies once: `npm install`
Build static pages and the locally bundled Anime.js animations: `npm run build`
Preview the generated files: `python -m http.server 4173 --directory public`
Then open http://localhost:4173

The estimate form posts to the Vercel function api/contact.js, which sends the request by SMTP (nodemailer).
Set these environment variables in the Vercel project (Settings > Environment Variables), then redeploy:
- SMTP_HOST, SMTP_PORT (465 by default; 587 uses STARTTLS), SMTP_USER, SMTP_PASS
- optional: SMTP_SECURE (true/false, overrides the port default), SMTP_FROM (defaults to SMTP_USER), CONTACT_TO (defaults to info@menendezlandscapingnj.com)
The email's Reply-To is the customer's address, so replying answers the customer directly.
SMTP account (GoDaddy cPanel): SMTP_HOST=mail.menendezlandscaping.net, SMTP_PORT=465, SMTP_USER=notifications@menendezlandscaping.net.
Keep SMTP_PASS only in Vercel, never in this repository.
The WhatsApp button uses the published business phone number; confirm the number is registered with WhatsApp before launch.
Social profile links were supplied by the business and are included in the footer and LocalBusiness schema.
The home hero uses a project photo from the provided FOTOS collection.
The nine client photos received on 2026-10-19 are in FOTOS/client-2026-10-19/ and appear in the gallery with their service names. They also illustrate the corresponding service pages.
