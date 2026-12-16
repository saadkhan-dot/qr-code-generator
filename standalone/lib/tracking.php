<?php
declare(strict_types=1);

function loadTrackingConfig(): ?array
{
    $candidates = [];
    $envPath = getenv('QR_STUDIO_CONFIG_PATH');
    if (is_string($envPath) && $envPath !== '') {
        $candidates[] = $envPath;
    }

    // Outside public_html when deployed at public_html/saad/qr-tool/
    $candidates[] = dirname(__DIR__, 4) . '/qr-studio-config.php';
    $candidates[] = dirname(__DIR__, 3) . '/qr-studio-config.php';
    $candidates[] = dirname(__DIR__, 2) . '/qr-studio-config.php';

    foreach ($candidates as $path) {
        if (is_string($path) && $path !== '' && is_file($path) && is_readable($path)) {
            $cfg = require $path;
            if (is_array($cfg) && !empty($cfg['dsn'])) {
                return $cfg;
            }
        }
    }

    return null;
}

function getTrackingPdo(?array $config): ?PDO
{
    if ($config === null || !extension_loaded('pdo')) {
        return null;
    }

    $dsn = (string) ($config['dsn'] ?? '');
    if ($dsn === '') {
        return null;
    }

    if (str_starts_with($dsn, 'mysql:') && !extension_loaded('pdo_mysql')) {
        return null;
    }
    if (str_starts_with($dsn, 'sqlite:') && !extension_loaded('pdo_sqlite')) {
        return null;
    }

    $user = $config['db_user'] ?? null;
    $pass = $config['db_pass'] ?? null;

    return new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function getHealthStatus(): array
{
    $pdoAvailable = extension_loaded('pdo');
    $pdoMysqlAvailable = extension_loaded('pdo_mysql');
    $config = loadTrackingConfig();
    $trackingConfigured = false;

    if ($config !== null) {
        try {
            $pdo = getTrackingPdo($config);
            if ($pdo !== null) {
                $pdo->query('SELECT 1 FROM qr_campaigns LIMIT 1');
                $trackingConfigured = true;
            }
        } catch (Throwable) {
            $trackingConfigured = false;
        }
    }

    return [
        'ok' => true,
        'trackingConfigured' => $trackingConfigured,
        'pdoAvailable' => $pdoAvailable,
        'pdoMysqlAvailable' => $pdoMysqlAvailable,
        'status' => $trackingConfigured ? 'ready' : 'unconfigured',
    ];
}

function validateDestinationUrlServer(string $rawUrl, string $qrType = 'url'): array
{
    $trimmed = trim($rawUrl);
    if ($trimmed === '' || strlen($trimmed) > 2048) {
        return ['valid' => false, 'error' => 'Destination URL is required and must be 2048 characters or fewer.'];
    }
    if (preg_match('/[\x00-\x1F\x7F\s]/', $trimmed)) {
        return ['valid' => false, 'error' => 'Destination URL cannot contain spaces or control characters.'];
    }

    $parts = parse_url($trimmed);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return ['valid' => false, 'error' => 'Enter a complete http:// or https:// destination URL.'];
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
        return ['valid' => false, 'error' => 'Embedded username/password credentials are not permitted in destination URLs.'];
    }

    $scheme = strtolower((string) $parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') {
        return ['valid' => false, 'error' => 'Only http:// and https:// destination URLs are permitted.'];
    }

    $host = strtolower(trim((string) $parts['host'], '[]'));
    if (
        $host === '' ||
        $host === 'localhost' ||
        str_ends_with($host, '.localhost') ||
        str_ends_with($host, '.local') ||
        str_ends_with($host, '.internal') ||
        str_ends_with($host, '.invalid') ||
        str_contains($host, '..') ||
        str_contains($host, '_')
    ) {
        return ['valid' => false, 'error' => 'Localhost, internal, and malformed hostnames are not permitted.'];
    }

    // Reject all IPv4 and IPv6 addresses (including loopback, private, and link-local)
    if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
        return ['valid' => false, 'error' => 'Direct IP addresses are not permitted as campaign destinations.'];
    }

    $labels = explode('.', $host);
    if (count($labels) < 2) {
        return ['valid' => false, 'error' => 'Enter a valid public domain name.'];
    }
    foreach ($labels as $label) {
        if ($label === '' || strlen($label) > 63 || !preg_match('/^[a-z0-9-]+$/', $label) || str_starts_with($label, '-') || str_ends_with($label, '-')) {
            return ['valid' => false, 'error' => 'Enter a valid public domain name.'];
        }
    }
    $tld = $labels[count($labels) - 1];
    if (!preg_match('/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/', $tld)) {
        return ['valid' => false, 'error' => 'Enter a valid public domain suffix.'];
    }

    if ($qrType === 'google-review') {
        $path = (string) ($parts['path'] ?? '/');
        $isShortReview = $host === 'g.page' && preg_match('/^\/r\/[^\/]+\/review\/?$/i', $path) === 1;
        $normPath = rtrim($path, '/') ?: '/';
        parse_str((string) ($parts['query'] ?? ''), $queryParams);
        $placeId = trim((string) ($queryParams['placeid'] ?? ''));
        $isPlaceIdReview = $host === 'search.google.com' && strcasecmp($normPath, '/local/writereview') === 0 && $placeId !== '';
        if (!$isShortReview && !$isPlaceIdReview) {
            return ['valid' => false, 'error' => 'Enter a complete Google review link (g.page/r/<token>/review or search.google.com/local/writereview?placeid=<id>).'];
        }
    }

    return ['valid' => true, 'url' => $trimmed];
}

function enforceRateLimit(array $config, string $actionKey, ?int $maxOverride = null): bool
{
    $max = max(1, (int) ($maxOverride ?? $config['rate_limit_max'] ?? 20));
    $window = max(60, (int) ($config['rate_limit_window_seconds'] ?? 3600));
    $clientIp = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $clientHash = hash('sha256', $actionKey . '|' . $clientIp);
    $dir = rtrim((string) ($config['rate_limit_dir'] ?? sys_get_temp_dir()), '/');
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    $file = $dir . '/qr_studio_rl_' . $clientHash . '.json';

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return true;
    }
    try {
        if (!flock($fp, LOCK_EX)) {
            return true;
        }
        $raw = stream_get_contents($fp);
        $now = time();
        $timestamps = [];
        $decoded = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $timestamps = array_values(array_filter($decoded, static fn ($t) => is_int($t) && ($now - $t) < $window));
        }
        if (count($timestamps) >= $max) {
            return false;
        }
        $timestamps[] = $now;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($timestamps));
        fflush($fp);
        return true;
    } finally {
        @flock($fp, LOCK_UN);
        fclose($fp);
    }
}

function classifyDeviceCategory(string $userAgent): string
{
    $ua = strtolower($userAgent);
    if ($ua === '') {
        return 'unknown';
    }
    if (preg_match('/ipad|tablet|playbook|silk|(android(?!.*mobile))/', $ua) === 1) {
        return 'tablet';
    }
    if (preg_match('/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/', $ua) === 1) {
        return 'mobile';
    }
    if (preg_match('/windows|macintosh|linux|x11|cros/', $ua) === 1) {
        return 'desktop';
    }
    return 'unknown';
}

function buildPublicRedirectUrl(array $config, string $token): string
{
    $base = rtrim((string) ($config['base_url'] ?? ''), '/');
    if ($base === '') {
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ((int) ($_SERVER['SERVER_PORT'] ?? 80) === 443);
        $scheme = $https ? 'https' : 'http';
        $host = (string) ($_SERVER['SERVER_NAME'] ?? 'localhost');
        $port = (int) ($_SERVER['SERVER_PORT'] ?? ($https ? 443 : 80));
        $portSuffix = (($https && $port !== 443) || (!$https && $port !== 80)) ? (':' . $port) : '';
        $dir = rtrim(str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/'))), '/');
        $base = $scheme . '://' . $host . $portSuffix . ($dir === '' ? '' : $dir);
    }
    return $base . '/redirect.php?t=' . rawurlencode($token);
}

function extractTokenInput(string $rawInput): string
{
    $trimmed = trim($rawInput);
    if ($trimmed === '') {
        return '';
    }
    if (str_contains($trimmed, '://') || str_contains($trimmed, 't=')) {
        $parts = parse_url($trimmed);
        if (is_array($parts) && !empty($parts['query'])) {
            parse_str((string) $parts['query'], $q);
            if (!empty($q['t']) && is_string($q['t'])) {
                return trim($q['t']);
            }
        }
    }
    return $trimmed;
}
