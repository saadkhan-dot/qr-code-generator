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
