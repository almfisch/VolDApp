<?php
declare(strict_types=1);

// Safe PNG cover image delivery from data/covers/
$coversDir = realpath(__DIR__ . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'covers');
$fileParam = isset($_GET['f']) && is_string($_GET['f']) ? basename($_GET['f']) : '';

if ($fileParam === '' || !$coversDir || !preg_match('/^[a-zA-Z0-9._-]+\.png$/i', $fileParam)) {
    http_response_code(404);
    exit;
}

$fullPath = realpath($coversDir . DIRECTORY_SEPARATOR . $fileParam);
if (!$fullPath || strpos($fullPath, $coversDir . DIRECTORY_SEPARATOR) !== 0 || !is_file($fullPath)) {
    http_response_code(404);
    exit;
}

header('X-Robots-Tag: noindex, nofollow');
header('Content-Type: image/png');
header('Cache-Control: public, max-age=31536000, immutable');
header('Content-Length: ' . filesize($fullPath));
readfile($fullPath);
