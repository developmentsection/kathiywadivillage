# Kathiyawadi Village website

React + Vite site for [kathiyawadivillage.com](https://kathiyawadivillage.com), hosted on Hostinger.

## Everyday use

```bash
npm install        # first time only
npm run dev        # local preview while editing
npm run build      # production build into dist/
```

Pushing to `main` runs the **Build for Hostinger** GitHub Action, which builds the
site and publishes `dist/` to the `hostinger` branch. Hostinger's Git deployment
pulls the `hostinger` branch into `public_html` (never connect it to `main`).

## Leads & Owner Dashboard (runs on Hostinger, no third-party services)

- Booking / event / franchise / investor forms send a WhatsApp message **and** save
  the lead through `public/api/leads.php` into a MySQL database on Hostinger.
- `/lead-dashboard` is the private Owner Dashboard: sign in, filter, change status,
  download CSV, and import CSV.
- Database and owner login live in `kv-config.php`, placed **outside** `public_html`
  (in `domains/kathiyawadivillage.com/`). Copy `kv-config.example.php` for the
  format. It is git-ignored; never commit the real file.
- Tables (`kv_leads`, `kv_login_attempts`) are created automatically on first use.

## Optional: deploy from this computer

Copy `.env.deploy.example` to `.env.deploy`, add Hostinger FTP details, then run
`npm run deploy`.
