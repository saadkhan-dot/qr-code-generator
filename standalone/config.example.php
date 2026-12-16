<?php
declare(strict_types=1);

/**
 * QR Studio Private Tracking Configuration Template.
 *
 * Copy this file OUTSIDE your public webroot (for example, to
 * `/home/<username>/qr-studio-config.php` when deployed in `public_html/saad/qr-tool/`)
 * and fill in your MySQL database credentials from MilesWeb mPanel.
 *
 * NEVER commit your real qr-studio-config.php file to Git.
 */
return [
    // MySQL DSN (recommended for MilesWeb)
    'dsn' => 'mysql:host=localhost;dbname=your_db_name;charset=utf8mb4',
    'db_user' => 'your_db_user',
    'db_pass' => 'your_db_password',

    // Public base URL of the qr-tool directory (no trailing slash)
    'base_url' => 'https://interntools.in/saad/qr-tool',

    // Campaign creation rate limit (per hashed client identifier)
    'rate_limit_max' => 20,
    'rate_limit_window_seconds' => 3600,
];
