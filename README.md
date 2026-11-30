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
- **Zero setup:** the API stores leads in a SQLite file it creates itself in
  `domains/kathiyawadivillage.com/kv-data/` (outside `public_html`, so it is not
  web-accessible and Git deploys never touch it).
- **Owner account:** created once at `/lead-dashboard` with the one-time setup
  code (only its SHA-256 hash is in `leads.php`). After that, setup is disabled.
- Optional: to use MySQL instead, put a `kv-config.php` next to `public_html`
  (format in `kv-config.example.php`; git-ignored, never commit the real one).

## Optional: deploy from this computer

Copy `.env.deploy.example` to `.env.deploy`, add Hostinger FTP details, then run
`npm run deploy`.
