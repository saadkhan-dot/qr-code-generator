<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/tracking.php';

function renderRedirectError(int $statusCode, string $title, string $message): never
{
    http_response_code($statusCode);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    $safeTitle = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    $safeMsg = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');
    echo "<!doctype html><html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>{$safeTitle}</title></head><body style=\"font-family:system-ui,sans-serif;max-width:480px;margin:64px auto;padding:0 20px;color:#0f172a\"><h1>{$safeTitle}</h1><p style=\"color:#475569\">{$safeMsg}</p></body></html>";
    exit;
}

$token = trim((string) ($_GET['t'] ?? ''));
if ($token === '' || !preg_match('/^[a-f0-9]{16,64}$/', $token)) {
    renderRedirectError(404, 'QR Link Not Found', 'This tracking link is invalid or incomplete.');
}

$config = loadTrackingConfig();
if ($config === null) {
    renderRedirectError(503, 'Tracking Unavailable', 'Scan tracking is not configured on this server.');
}

try {
    $pdo = getTrackingPdo($config);
    if ($pdo === null) {
        renderRedirectError(503, 'Tracking Unavailable', 'Database driver is unavailable.');
    }

    $tokenHash = hash('sha256', $token);
    $stmt = $pdo->prepare(
        'SELECT id, destination_url, is_active FROM qr_campaigns WHERE token_hash = :token_hash LIMIT 1'
    );
    $stmt->execute([':token_hash' => $tokenHash]);
    $campaign = $stmt->fetch();

    if (!$campaign || (int) $campaign['is_active'] !== 1) {
        renderRedirectError(404, 'QR Link Not Found', 'This QR campaign does not exist or is no longer active.');
    }

    $destCheck = validateDestinationUrlServer((string) $campaign['destination_url'], 'url');
    if (!$destCheck['valid']) {
        renderRedirectError(400, 'Invalid Destination', 'The configured destination URL is not valid.');
    }

    $scanDate = gmdate('Y-m-d');
    $deviceCategory = classifyDeviceCategory((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''));
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);

    if ($driver === 'sqlite') {
        $incStmt = $pdo->prepare(
            'INSERT INTO qr_scan_daily (campaign_id, scan_date, device_category, scan_count) VALUES (:campaign_id, :scan_date, :device_category, 1) ON CONFLICT(campaign_id, scan_date, device_category) DO UPDATE SET scan_count = scan_count + 1'
        );
    } else {
        $incStmt = $pdo->prepare(
            'INSERT INTO qr_scan_daily (campaign_id, scan_date, device_category, scan_count) VALUES (:campaign_id, :scan_date, :device_category, 1) ON DUPLICATE KEY UPDATE scan_count = scan_count + 1'
        );
    }
    $incStmt->execute([
        ':campaign_id' => (int) $campaign['id'],
        ':scan_date' => $scanDate,
        ':device_category' => $deviceCategory,
    ]);

    header('Cache-Control: no-store, no-cache, must-revalidate');
    header('Location: ' . $destCheck['url'], true, 302);
    exit;
} catch (Throwable) {
    renderRedirectError(500, 'Redirect Error', 'Unable to process this QR redirect right now.');
}
