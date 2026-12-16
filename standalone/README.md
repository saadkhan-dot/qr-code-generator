# QR Studio (Standalone PHP)

Zero-build, client-side QR Studio built with Plain PHP, HTML5, CSS3, and Vanilla JavaScript (ES Modules) with a locally vendored `qr-code-styling` v1.9.2 bundle.

## Run Locally

From the repository root:

```bash
php -S 127.0.0.1:8080 -t standalone
```

Then open `http://127.0.0.1:8080/` in your browser. No Node.js, npm, or build step is required at runtime.

## UPI Merchant Payment Card & NPCI Notice

When **UPI Payment** is selected, users can switch between **Simple QR** (plain black-and-white QR) and **Designed Card** (a portrait-oriented merchant payment card with merchant name, optional logo, centered QR with quiet zone, `UPI ID`, optional amount/note, and footer). Full-card exports are supported in **PNG**, **JPG**, **WebP**, and **SVG** alongside QR-only exports.

> **Important Compliance Notice:** This template is a non-certified prototype and is **not** NPCI-approved. It intentionally excludes official NPCI, BHIM, UPI, PhonePe, Google Pay, and Paytm brand marks and reserves a placeholder area for authorized assets. Any merchant QR artwork requires applicable NPCI approval and adherence to the current BHIM-UPI brand guidelines before production deployment.

## Dynamic QR Scan Tracking (Optional — URL & Google Review)

QR Studio supports optional **Track Scans** mode for **URL** and **Google Review** QR codes (Plain Text, Wi-Fi, vCard, and UPI remain strictly client-side static QRs). When tracking is not configured, static QR generation continues to work with zero errors.

### Required PHP Extensions

- `PDO`
- `pdo_mysql`
- `json`
- `mbstring`
- `openssl`

### MilesWeb mPanel MySQL Setup

1. In MilesWeb mPanel, open **MySQL Databases** and create a database (e.g. `qr_studio`) and database user with `SELECT`, `INSERT`, `UPDATE`, `DELETE` privileges.
2. Open **phpMyAdmin** and import `standalone/database/schema.sql` to create `qr_campaigns` and `qr_scan_daily`.
3. Copy `standalone/config.example.php` to `qr-studio-config.php` **outside** `public_html/` (e.g. in your home directory above `public_html/` or one level above `saad/qr-tool/`), and fill in your `dsn`, `db_user`, `db_pass`, and `base_url` (`https://interntools.in/saad/qr-tool`).
4. Do **not** commit `qr-studio-config.php` or place credentials inside `public_html/`.
5. Verify configuration by visiting `https://interntools.in/saad/qr-tool/api.php?action=health` — when configured and connected, it returns `{"ok":true,"status":"ready","trackingConfigured":true}`.

## Physical-Device Scan Testing Matrix

Automated `jsQR` decoding verifies payload integrity in software, but physical camera testing should be performed before production sign-off across:

- iOS Camera (iPhone) and Android Camera / Google Lens
- Static URL, Tracked URL (`redirect.php?t=...`), and Google Review QR
- Center-logo QRs at `10%` and `15%` across `512px`, `1024px`, `2048px` PNG and `SVG`
- Plain Text, Wi-Fi, vCard, and UPI Payment cards (Simple QR and Designed Card)
