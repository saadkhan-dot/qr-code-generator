<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/tracking.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

function sendJson(int $statusCode, array $payload): never
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

$action = (string) ($_GET['action'] ?? '');

if ($action === 'health' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    sendJson(200, getHealthStatus());
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(405, ['ok' => false, 'error' => 'Method not allowed.']);
}

$rawBody = file_get_contents('php://input');
$body = is_string($rawBody) ? json_decode($rawBody, true) : null;
if (!is_array($body)) {
    sendJson(400, ['ok' => false, 'error' => 'Invalid JSON request body.']);
}

$config = loadTrackingConfig();
if ($config === null) {
    sendJson(503, ['ok' => false, 'error' => 'Scan tracking is not configured on this server. Static QR generation remains available.']);
}

try {
    $pdo = getTrackingPdo($config);
    if ($pdo === null) {
        sendJson(503, ['ok' => false, 'error' => 'Database driver is unavailable on this server.']);
    }

    if ($action === 'create') {
        if (!enforceRateLimit($config, 'create_campaign')) {
            sendJson(429, ['ok' => false, 'error' => 'Too many campaigns created recently. Please try again later.']);
        }

        $qrType = trim((string) ($body['qrType'] ?? ''));
        if ($qrType !== 'url' && $qrType !== 'google-review') {
            sendJson(400, ['ok' => false, 'error' => 'Scan tracking is supported only for Website URL and Google Review QR codes.']);
        }

        $campaignName = trim((string) ($body['campaignName'] ?? ''));
        $sourceChannel = trim((string) ($body['sourceChannel'] ?? ''));
        $destinationUrl = trim((string) ($body['destinationUrl'] ?? ''));

        if ($campaignName === '' || mb_strlen($campaignName) < 2 || mb_strlen($campaignName) > 120) {
            sendJson(400, ['ok' => false, 'error' => 'Campaign name must be between 2 and 120 characters.']);
        }
        if ($sourceChannel === '' || mb_strlen($sourceChannel) < 2 || mb_strlen($sourceChannel) > 80) {
            sendJson(400, ['ok' => false, 'error' => 'Source / channel must be between 2 and 80 characters.']);
        }

        $urlCheck = validateDestinationUrlServer($destinationUrl, $qrType);
        if (!$urlCheck['valid']) {
            sendJson(400, ['ok' => false, 'error' => $urlCheck['error']]);
        }

        $token = bin2hex(random_bytes(16));
        $tokenHash = hash('sha256', $token);
        $managementSecret = bin2hex(random_bytes(16));
        $secretHash = password_hash($managementSecret, PASSWORD_DEFAULT);

        $stmt = $pdo->prepare(
            'INSERT INTO qr_campaigns (token_hash, campaign_name, source_channel, destination_url, secret_hash, is_active) VALUES (:token_hash, :campaign_name, :source_channel, :destination_url, :secret_hash, 1)'
        );
        $stmt->execute([
            ':token_hash' => $tokenHash,
            ':campaign_name' => $campaignName,
            ':source_channel' => $sourceChannel,
            ':destination_url' => $urlCheck['url'],
            ':secret_hash' => $secretHash,
        ]);

        $createdAt = gmdate('Y-m-d\TH:i:s\Z');
        $trackingUrl = buildPublicRedirectUrl($config, $token);

        sendJson(201, [
            'ok' => true,
            'token' => $token,
            'trackingUrl' => $trackingUrl,
            'managementSecret' => $managementSecret,
            'campaignName' => $campaignName,
            'sourceChannel' => $sourceChannel,
            'destinationUrl' => $urlCheck['url'],
            'createdAt' => $createdAt,
        ]);
    }

    if ($action === 'analytics') {
        if (!enforceRateLimit($config, 'analytics_lookup', 60)) {
            sendJson(429, ['ok' => false, 'error' => 'Too many analytics requests. Please try again later.']);
        }

        $token = extractTokenInput((string) ($body['token'] ?? ''));
        $managementSecret = trim((string) ($body['managementSecret'] ?? ''));

        if ($token === '' || !preg_match('/^[a-f0-9]{16,64}$/', $token)) {
            sendJson(400, ['ok' => false, 'error' => 'Enter a valid tracking token or tracking URL.']);
        }
        if ($managementSecret === '') {
            sendJson(401, ['ok' => false, 'error' => 'Management secret is required to view campaign analytics.']);
        }

        $tokenHash = hash('sha256', $token);
        $stmt = $pdo->prepare(
            'SELECT id, campaign_name, source_channel, destination_url, secret_hash, is_active, created_at FROM qr_campaigns WHERE token_hash = :token_hash LIMIT 1'
        );
        $stmt->execute([':token_hash' => $tokenHash]);
        $campaign = $stmt->fetch();

        if (!$campaign || !password_verify($managementSecret, (string) $campaign['secret_hash'])) {
            sendJson(403, ['ok' => false, 'error' => 'Invalid tracking token or management secret.']);
        }

        $scanStmt = $pdo->prepare(
            'SELECT scan_date, device_category, scan_count FROM qr_scan_daily WHERE campaign_id = :campaign_id ORDER BY scan_date DESC, device_category ASC'
        );
        $scanStmt->execute([':campaign_id' => (int) $campaign['id']]);
        $rows = $scanStmt->fetchAll();

        $totalScans = 0;
        $devices = ['mobile' => 0, 'tablet' => 0, 'desktop' => 0, 'unknown' => 0];
        $dailyTotals = [];

        foreach ($rows as $row) {
            $count = (int) $row['scan_count'];
            $date = (string) $row['scan_date'];
            $dev = (string) $row['device_category'];
            $totalScans += $count;
            if (!isset($devices[$dev])) {
                $devices['unknown'] += $count;
            } else {
                $devices[$dev] += $count;
            }
            if (!isset($dailyTotals[$date])) {
                $dailyTotals[$date] = 0;
            }
            $dailyTotals[$date] += $count;
        }

        $daily = [];
        foreach ($dailyTotals as $date => $count) {
            $daily[] = ['date' => $date, 'scans' => $count];
        }

        sendJson(200, [
            'ok' => true,
            'campaign' => [
                'campaignName' => (string) $campaign['campaign_name'],
                'sourceChannel' => (string) $campaign['source_channel'],
                'destinationUrl' => (string) $campaign['destination_url'],
                'createdAt' => (string) $campaign['created_at'],
                'isActive' => (int) $campaign['is_active'] === 1,
            ],
            'totalScans' => $totalScans,
            'daily' => $daily,
            'devices' => $devices,
        ]);
    }

    sendJson(404, ['ok' => false, 'error' => 'Unknown API action.']);
} catch (RateLimitStorageException) {
    sendJson(503, ['ok' => false, 'error' => 'Rate limiting is temporarily unavailable. Please try again later.']);
} catch (Throwable) {
    sendJson(500, ['ok' => false, 'error' => 'Unable to process tracking request right now.']);
}
