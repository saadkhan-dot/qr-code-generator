<?php
declare(strict_types=1);
?><!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>QR Studio — Free, Private &amp; Print-Ready QR Generator</title>
  <meta
    name="description"
    content="Create, customize, and download static QR codes for URLs, UPI Payments, Google Reviews, Wi-Fi, vCards, and Plain Text directly in your browser."
  />
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('qr-studio-theme');
        var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        var theme = saved === 'dark' || saved === 'light' ? saved : (prefersDark ? 'dark' : 'light');
        document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="./assets/css/app.css" />
  <link rel="stylesheet" href="./assets/css/responsive.css" />
</head>
<body>
  <header class="studio-header">
    <div class="studio-header-inner">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM18 18h3v3h-3z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <div>
          <span class="brand-name">QR Studio</span>
          <span class="brand-tag">Client-side &bull; Zero Signup</span>
        </div>
      </div>
      <div class="header-meta">
        <span class="privacy-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Runs 100% in your browser
        </span>
        <button type="button" id="theme-toggle-btn" class="theme-toggle-btn" aria-label="Toggle dark mode" aria-pressed="false">
          <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
          <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="5" />
            <line x1="12" y1="1" x2="12" y2="3" />
            <line x1="12" y1="21" x2="12" y2="23" />
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
            <line x1="1" y1="12" x2="3" y2="12" />
            <line x1="21" y1="12" x2="23" y2="12" />
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
          </svg>
          <span id="theme-toggle-label">Dark</span>
        </button>
      </div>
    </div>
  </header>

  <main class="studio-shell">
    <div class="studio-grid">
      <!-- LEFT: QR Type Navigation -->
      <aside class="studio-nav card" aria-label="QR Code Types">
        <p class="section-eyebrow">QR Types</p>
        <nav id="qr-type-nav" class="type-nav" role="tablist" aria-label="QR Code Type"></nav>
      </aside>

      <!-- CENTRE: Input Form + Simple/Designed Mode + Customization -->
      <section class="studio-editor" aria-label="QR Content and Design">
        <div class="card editor-card">
          <div class="editor-header">
            <div>
              <h1 id="type-heading" class="editor-title">Website URL</h1>
              <p id="type-description" class="editor-subtitle">Link any webpage, menu, or landing page.</p>
            </div>
            <button type="button" id="clear-input-btn" class="btn-ghost-sm" hidden>Clear</button>
          </div>

          <div id="qr-form-container" class="form-stack"></div>

          <div id="general-form-error" class="inline-alert inline-alert-error" role="alert" hidden></div>
          <div id="general-form-notice" class="inline-notice" hidden></div>
        </div>

        <div class="card mode-card">
          <div class="mode-header">
            <div>
              <h2 class="card-title">QR Style Mode</h2>
              <p class="card-subtitle">Start with a classic code or customize colors, shapes, and logo.</p>
            </div>
            <div class="segmented" role="radiogroup" aria-label="QR Style Mode">
              <button type="button" id="mode-simple-btn" role="radio" aria-checked="true" class="seg-btn is-active">
                Simple QR
              </button>
              <button type="button" id="mode-designed-btn" role="radio" aria-checked="false" class="seg-btn">
                Designed QR
              </button>
            </div>
          </div>
        </div>

        <div id="customization-panel" class="card custom-card" hidden>
          <div class="custom-panel-head">
            <button
              type="button"
              id="toggle-custom-collapse-btn"
              class="collapse-toggle-btn"
              aria-expanded="true"
              aria-controls="customization-body"
            >
              <span>Customize your QR</span>
              <svg class="collapse-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <button type="button" id="reset-design-btn" class="btn-ghost-sm" disabled>Reset Design</button>
          </div>

          <div id="customization-body" class="custom-panel-body">

            <!-- Preset Themes -->
            <div class="custom-block">
              <div class="block-head">
                <span class="block-label">Color Themes</span>
                <span id="custom-theme-badge" class="badge-muted" hidden>Custom</span>
              </div>
              <div id="preset-themes-grid" class="themes-grid" role="radiogroup" aria-label="Color Themes"></div>
            </div>

            <!-- Foreground & Background Colors -->
            <div class="custom-block color-grid">
              <div class="field">
                <label for="fg-color-hex" class="field-label">Foreground</label>
                <div class="color-input-wrap">
                  <input id="fg-color-picker" type="color" value="#000000" aria-label="Foreground picker" class="color-swatch" />
                  <input id="fg-color-hex" type="text" value="#000000" maxlength="7" placeholder="#000000" class="input-mono" />
                </div>
                <p id="fg-color-error" class="field-error" role="alert" hidden></p>
              </div>
              <div class="field">
                <label for="bg-color-hex" class="field-label">Background</label>
                <div class="color-input-wrap">
                  <input id="bg-color-picker" type="color" value="#ffffff" aria-label="Background picker" class="color-swatch" />
                  <input id="bg-color-hex" type="text" value="#ffffff" maxlength="7" placeholder="#ffffff" class="input-mono" />
                </div>
                <p id="bg-color-error" class="field-error" role="alert" hidden></p>
              </div>
            </div>

            <!-- Dot Style -->
            <div class="custom-block">
              <span class="block-label">Dot Style</span>
              <div id="dot-style-group" class="option-grid-4" role="radiogroup" aria-label="QR Dot Style"></div>
            </div>

            <!-- Corner Styles -->
            <div class="custom-block">
              <span class="block-label">Corner Frame</span>
              <div id="corner-square-group" class="option-grid-3" role="radiogroup" aria-label="Corner Frame Style"></div>
            </div>
            <div class="custom-block">
              <span class="block-label">Corner Inner Dot</span>
              <div id="corner-dot-group" class="option-grid-2" role="radiogroup" aria-label="Corner Inner Dot Style"></div>
            </div>

            <!-- Center Logo -->
            <div class="custom-block">
              <div class="block-head">
                <span class="block-label">Center Logo</span>
                <span id="logo-hint-text" class="hint-text">18 bundled icons</span>
              </div>

              <div class="segmented segmented-full" role="tablist" aria-label="Center Logo Source">
                <button type="button" id="logo-tab-gallery" role="tab" aria-selected="true" class="seg-btn is-active">
                  Logo Gallery
                </button>
                <button type="button" id="logo-tab-upload" role="tab" aria-selected="false" class="seg-btn">
                  Upload Your Own
                </button>
              </div>

              <div id="logo-gallery-pane" class="logo-pane">
                <input
                  id="logo-gallery-search"
                  type="search"
                  placeholder="Search icons (e.g., wifi, pay, map)..."
                  aria-label="Search logo gallery"
                  class="input-text"
                />
                <div id="logo-category-pills" class="pill-row" role="group" aria-label="Logo Categories"></div>
                <div id="logo-gallery-grid" class="gallery-grid" role="group" aria-label="Gallery Icons"></div>
                <p id="logo-gallery-empty" class="empty-note" hidden>No matching icons found.</p>
              </div>

              <div id="logo-upload-pane" class="logo-pane" hidden>
                <input id="logo-upload-input" type="file" accept="image/png,image/jpeg" hidden />
                <button type="button" id="logo-upload-trigger" class="upload-drop-btn">
                  Upload Logo (PNG / JPEG, max 2 MB)
                </button>
              </div>

              <div id="active-logo-card" class="active-logo-card" hidden>
                <div class="active-logo-row">
                  <div class="active-logo-info">
                    <img id="active-logo-thumb" src="" alt="Uploaded logo preview" class="active-logo-thumb" />
                    <span id="active-logo-name" class="active-logo-name"></span>
                  </div>
                  <button type="button" id="remove-logo-btn" class="btn-outline-xs">Remove Logo</button>
                </div>
                <div class="slider-row">
                  <div class="block-head">
                    <label for="logo-size-slider" class="field-label">Logo Size</label>
                    <span id="logo-size-label" class="mono-badge">15%</span>
                  </div>
                  <input id="logo-size-slider" type="range" min="10" max="15" step="1" value="15" class="range-input" />
                </div>
                <p class="inline-alert inline-alert-warn">
                  Logos can reduce QR scannability. Error correction is automatically set to High (H); test with a scanner before printing.
                </p>
              </div>

              <p id="logo-error-msg" class="field-error" role="alert" hidden></p>
            </div>
          </div>
        </div>

        <!-- Optional Scan Tracking & Campaign Attribution (URL & Google Review only) -->
        <div id="tracking-panel" class="card custom-card" hidden>
          <div class="mode-row">
            <div>
              <h2 class="sub-heading">Scan Tracking &amp; Attribution</h2>
              <p class="sub-desc">Optional dynamic redirect link to count scans by campaign and source.</p>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Tracking Mode">
              <button type="button" id="track-mode-static" role="radio" aria-checked="true" class="seg-btn is-active">
                Static QR
              </button>
              <button type="button" id="track-mode-dynamic" role="radio" aria-checked="false" class="seg-btn">
                Track Scans
              </button>
            </div>
          </div>

          <div id="tracking-body" class="tracking-body" hidden>
            <p id="tracking-health-banner" class="inline-alert inline-alert-warn" hidden></p>

            <div class="field-grid-2">
              <div class="field">
                <div class="field-head">
                  <label for="track-campaign-name" class="field-label">Campaign Name <span class="req-star" aria-hidden="true">*</span></label>
                </div>
                <input id="track-campaign-name" type="text" maxlength="120" placeholder="e.g., Diwali Promotion" class="input-text" />
              </div>
              <div class="field">
                <div class="field-head">
                  <label for="track-source-channel" class="field-label">Source / Channel <span class="req-star" aria-hidden="true">*</span></label>
                </div>
                <input id="track-source-channel" type="text" maxlength="80" list="track-source-suggestions" placeholder="e.g., Instagram, Printed Poster" class="input-text" />
                <datalist id="track-source-suggestions">
                  <option value="Instagram"></option>
                  <option value="Printed Poster"></option>
                  <option value="Store Counter"></option>
                  <option value="WhatsApp"></option>
                  <option value="Flyer"></option>
                </datalist>
              </div>
            </div>

            <div class="tracking-actions">
              <button type="button" id="create-trackable-btn" class="btn-primary">Create Trackable QR</button>
            </div>
            <p id="track-create-error" class="field-error" role="alert" hidden></p>

            <div id="track-created-box" class="track-created-box" hidden>
              <div class="block-head">
                <span class="field-label">Trackable Campaign Ready</span>
                <div class="track-btn-row">
                  <button type="button" id="track-copy-creds-btn" class="btn-outline-xs">Copy Access Info</button>
                  <button type="button" id="track-save-creds-btn" class="btn-outline-xs">Save .txt</button>
                </div>
              </div>
              <p class="track-kv"><strong>QR Redirect URL:</strong> <span id="track-created-url" class="mono-inline"></span></p>
              <p class="track-kv"><strong>Original Destination:</strong> <span id="track-created-dest" class="mono-inline"></span></p>
              <p class="track-kv"><strong>Management Secret:</strong> <span id="track-created-secret" class="mono-inline"></span></p>
              <p class="inline-alert inline-alert-warn">
                Save this management secret now. Losing it means losing access to this campaign&apos;s analytics.
              </p>
            </div>

            <div class="export-section-divider"></div>

            <div id="analytics-lookup-panel" class="analytics-panel">
              <div class="block-head">
                <span class="block-label">Campaign Analytics</span>
                <button type="button" id="analytics-csv-btn" class="btn-outline-xs" hidden>Export CSV</button>
              </div>
              <div class="field-grid-2">
                <div class="field">
                  <label for="analytics-token-input" class="field-label">Tracking URL or Token</label>
                  <input id="analytics-token-input" type="text" placeholder="Paste redirect.php?t=... or token" class="input-mono" />
                </div>
                <div class="field">
                  <label for="analytics-secret-input" class="field-label">Management Secret</label>
                  <input id="analytics-secret-input" type="password" placeholder="Enter management secret" class="input-mono" autocomplete="off" />
                </div>
              </div>
              <div class="tracking-actions">
                <button type="button" id="analytics-fetch-btn" class="btn-secondary">View Analytics</button>
              </div>
              <p id="analytics-error" class="field-error" role="alert" hidden></p>

              <div id="analytics-results" class="analytics-results" hidden>
                <div class="analytics-summary-grid">
                  <div class="analytics-stat">
                    <span class="stat-label">Campaign</span>
                    <strong id="stat-campaign-name"></strong>
                  </div>
                  <div class="analytics-stat">
                    <span class="stat-label">Source / Channel</span>
                    <strong id="stat-source-channel"></strong>
                  </div>
                  <div class="analytics-stat">
                    <span class="stat-label">Total Scans</span>
                    <strong id="stat-total-scans">0</strong>
                  </div>
                  <div class="analytics-stat">
                    <span class="stat-label">Created</span>
                    <strong id="stat-created-at"></strong>
                  </div>
                </div>
                <p class="track-kv"><strong>Destination:</strong> <span id="stat-destination-url" class="mono-inline"></span></p>
                <p class="track-kv">
                  <strong>Devices:</strong>
                  Mobile <span id="stat-dev-mobile">0</span> &bull;
                  Tablet <span id="stat-dev-tablet">0</span> &bull;
                  Desktop <span id="stat-dev-desktop">0</span> &bull;
                  Unknown <span id="stat-dev-unknown">0</span>
                </p>
                <div id="analytics-daily-wrap" class="analytics-daily-wrap" hidden>
                  <table class="analytics-table">
                    <thead>
                      <tr><th>Date (UTC)</th><th>Scans</th></tr>
                    </thead>
                    <tbody id="analytics-daily-body"></tbody>
                  </table>
                </div>
              </div>

              <p class="hint-text">
                Privacy &amp; Attribution: QR Studio records aggregate scan counts, UTC date, and broad device category only (no GPS, raw IP, or personal identity). Source attribution comes from creating a separate QR link per channel.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- RIGHT: Live Preview & Export Controls -->
      <aside class="studio-preview" aria-label="Live QR Preview and Export">
        <div class="card preview-card">
          <div class="preview-top">
            <span class="section-eyebrow">Live Preview</span>
            <span id="preview-status-pill" class="status-pill status-idle">Waiting for input</span>
          </div>

          <div id="preview-stage" class="preview-stage" hidden>
            <div id="upi-card-shell" class="upi-card-shell">
              <div id="upi-card-header" class="upi-card-header" hidden>
                <div id="upi-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="upi-card-logo-img" src="" alt="Merchant logo" class="upi-card-logo-img" />
                </div>
                <span class="upi-card-eyebrow">UPI Merchant Payment</span>
                <h3 id="upi-card-merchant" class="upi-card-merchant"></h3>
                <p class="upi-card-scan-title">SCAN &amp; PAY</p>
              </div>

              <div id="review-card-header" class="upi-card-header" hidden>
                <div id="review-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="review-card-logo-img" src="" alt="Business logo" class="upi-card-logo-img" />
                </div>
                <h3 id="review-card-business" class="upi-card-merchant" hidden></h3>
                <p class="review-card-heading">Enjoyed your experience?</p>
                <div class="review-card-stars" aria-hidden="true">&#9733; &#9733; &#9733; &#9733; &#9733;</div>
                <p id="review-card-cta" class="review-card-cta">We&apos;d love your feedback!</p>
              </div>

              <div id="wifi-card-header" class="upi-card-header" hidden>
                <div id="wifi-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="wifi-card-logo-img" src="" alt="Location logo" class="upi-card-logo-img" />
                </div>
                <div id="wifi-card-emblem" class="wifi-card-emblem" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                    <circle cx="12" cy="19.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <span class="upi-card-eyebrow">Wi-Fi Access</span>
                <p id="wifi-card-location" class="wifi-card-location" hidden></p>
                <h3 id="wifi-card-ssid" class="upi-card-merchant"></h3>
              </div>

              <div id="vcard-card-header" class="upi-card-header" hidden>
                <div id="vcard-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="vcard-card-logo-img" src="" alt="Contact logo" class="upi-card-logo-img" />
                </div>
                <span class="upi-card-eyebrow">Digital Business Card</span>
                <h3 id="vcard-card-name" class="upi-card-merchant"></h3>
                <p id="vcard-card-role" class="vcard-card-role" hidden></p>
              </div>

              <div id="url-card-header" class="upi-card-header" hidden>
                <div id="url-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="url-card-logo-img" src="" alt="Website logo" class="upi-card-logo-img" />
                </div>
                <div id="url-card-emblem" class="wifi-card-emblem" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                  </svg>
                </div>
                <h3 id="url-card-title" class="upi-card-merchant" hidden></h3>
                <p class="upi-card-eyebrow">SCAN TO VISIT</p>
              </div>

              <div id="text-card-header" class="upi-card-header" hidden>
                <div id="text-card-logo-wrap" class="upi-card-logo-wrap" hidden>
                  <img id="text-card-logo-img" src="" alt="Card logo" class="upi-card-logo-img" />
                </div>
                <div id="text-card-emblem" class="wifi-card-emblem" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                </div>
                <h3 id="text-card-heading-preview" class="upi-card-merchant" hidden></h3>
                <p id="text-card-intro-preview" class="vcard-card-role" hidden></p>
              </div>

              <div id="upi-card-qr-box" class="upi-card-qr-box">
                <div id="qr-preview-mount" class="qr-mount" hidden></div>
              </div>

              <div id="upi-card-footer" class="upi-card-footer" hidden>
                <div class="upi-card-vpa-pill">
                  <span>UPI ID:</span>
                  <strong id="upi-card-vpa"></strong>
                </div>
                <div id="upi-card-amount-pill" class="upi-card-amount-pill" hidden></div>
                <p id="upi-card-note" class="upi-card-note" hidden></p>
                <div class="upi-card-divider"></div>
                <p class="upi-card-instruction">Scan &amp; Pay with any UPI app</p>
                <div class="upi-card-brand-slot">
                  Space for authorized UPI / BHIM branding
                </div>
              </div>

              <div id="review-card-footer" class="upi-card-footer" hidden>
                <p class="upi-card-instruction">Scan to leave a review</p>
                <div class="upi-card-divider"></div>
                <p class="review-card-subfooter">Your feedback helps us improve.</p>
                <span class="review-card-brand-pill">Google Review</span>
              </div>

              <div id="wifi-card-footer" class="upi-card-footer" hidden>
                <p class="upi-card-instruction">Scan to connect to Wi-Fi</p>
                <div id="wifi-card-security" class="upi-card-amount-pill"></div>
                <div id="wifi-card-password-pill" class="upi-card-vpa-pill" hidden>
                  <span>Password:</span>
                  <strong id="wifi-card-password-text"></strong>
                </div>
                <div class="upi-card-divider"></div>
                <p id="wifi-card-footer-msg" class="review-card-subfooter">Point your phone camera at the QR code to join</p>
              </div>

              <div id="vcard-card-footer" class="upi-card-footer" hidden>
                <p class="upi-card-instruction">Scan to save contact</p>
                <div id="vcard-card-details" class="vcard-card-details" hidden>
                  <div id="vcard-card-phone-row" class="vcard-card-row" hidden>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    <span id="vcard-card-phone"></span>
                  </div>
                  <div id="vcard-card-email-row" class="vcard-card-row" hidden>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                    <span id="vcard-card-email"></span>
                  </div>
                  <div id="vcard-card-website-row" class="vcard-card-row" hidden>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                    <span id="vcard-card-website"></span>
                  </div>
                </div>
                <div class="upi-card-divider"></div>
                <p class="review-card-subfooter">Save this contact to your phone</p>
              </div>

              <div id="url-card-footer" class="upi-card-footer" hidden>
                <div id="url-card-url-pill" class="url-card-pill"></div>
                <p id="url-card-cta-preview" class="review-card-cta" hidden></p>
                <div class="upi-card-divider"></div>
                <p class="review-card-subfooter">Scan with your camera to open this link.</p>
              </div>

              <div id="text-card-footer" class="upi-card-footer" hidden>
                <p class="upi-card-eyebrow">SCAN TO READ</p>
                <div class="text-card-snippet">
                  <span class="text-card-summary-label">Message Summary</span>
                  <div id="text-card-snippet"></div>
                </div>
                <div class="upi-card-divider"></div>
                <p class="review-card-subfooter">Scan to view the full message.</p>
              </div>
            </div>
          </div>

          <p id="qr-preview-caption" class="preview-caption" hidden></p>
          <p id="qr-preview-meta" class="preview-meta" hidden></p>

          <div id="qr-readability-box" class="inline-alert inline-alert-warn" role="status" aria-label="QR Readability Warnings" hidden>
            <p class="warn-title">Readability Notice</p>
            <ul id="qr-readability-list" class="warn-list"></ul>
          </div>
        </div>

        <div class="card export-card">
          <div id="upi-card-export-section" class="upi-card-export-section" hidden>
            <div class="block-head">
              <span id="card-export-title" class="field-label">Full Merchant Card</span>
              <span class="hint-text">1200 &times; 1600 print</span>
            </div>
            <div class="export-grid">
              <button type="button" id="export-card-png-btn" class="btn-primary" disabled>Card PNG</button>
              <button type="button" id="export-card-jpg-btn" class="btn-secondary" disabled>Card JPG</button>
              <button type="button" id="export-card-webp-btn" class="btn-secondary" disabled>Card WebP</button>
              <button type="button" id="export-card-svg-btn" class="btn-secondary" disabled>Card SVG</button>
            </div>
            <div class="export-section-divider"></div>
          </div>

          <div class="export-size-row">
            <span id="qr-only-export-label" class="field-label">Image Size</span>
            <div id="png-resolution-group" class="segmented" role="radiogroup" aria-label="PNG Resolution"></div>
          </div>

          <div class="export-grid">
            <button type="button" id="export-png-btn" class="btn-primary" disabled>Download PNG (1024px)</button>
            <button type="button" id="export-jpg-btn" class="btn-secondary" disabled>Download JPG (1024px)</button>
            <button type="button" id="export-webp-btn" class="btn-secondary" disabled>Download WebP (1024px)</button>
            <button type="button" id="export-svg-btn" class="btn-secondary" disabled>Download SVG</button>
          </div>

          <p id="export-error-msg" class="field-error text-center" role="alert" hidden></p>
        </div>
      </aside>
    </div>
  </main>

  <script src="./assets/vendor/qr-code-styling.js"></script>
  <script type="module" src="./assets/js/app.js"></script>
</body>
</html>
