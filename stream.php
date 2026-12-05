<?php
declare(strict_types=1);

// Safe audio streaming with HTTP Range (206 Partial Content) support and optional download.
$baseDir = __DIR__;
$dataMusicDir = realpath($baseDir . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'music');
$legacyMusicDir = realpath($baseDir . DIRECTORY_SEPARATOR . 'music');
$playlistsFile = $baseDir . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'playlists.json';

$fileParam = isset($_GET['f']) && is_string($_GET['f']) ? basename($_GET['f']) : '';
$download = isset($_GET['dl']) && $_GET['dl'] === '1';

if ($fileParam === '' || !preg_match('/^[a-zA-Z0-9._-]+\.(mp3|m4a|ogg)$/i', $fileParam)) {
    http_response_code(404);
    exit('Not found');
}

$fullPath = false;
foreach ([$dataMusicDir, $legacyMusicDir] as $dir) {
    if (!$dir) continue;
    $candidate = realpath($dir . DIRECTORY_SEPARATOR . $fileParam);
    if ($candidate && strpos($candidate, $dir . DIRECTORY_SEPARATOR) === 0 && is_file($candidate)) {
        $fullPath = $candidate;
        break;
    }
}

if (!$fullPath) {
    http_response_code(404);
    exit('Not found');
}

// Look up containing playlist's download permission & pretty song title
$downloadName = $fileParam;
$songIdParam = isset($_GET['s']) && is_string($_GET['s']) ? trim($_GET['s']) : '';
if ($download && is_file($playlistsFile)) {
    $raw = file_get_contents($playlistsFile);
    $decoded = $raw ? json_decode($raw, true) : null;
    if (is_array($decoded)) {
        $ext = pathinfo($fileParam, PATHINFO_EXTENSION);
        $matchedAny = false;
        $allowed = false;

        if ($songIdParam !== '') {
            foreach ($decoded as $pl) {
                if (!empty($pl['songs']) && is_array($pl['songs'])) {
                    foreach ($pl['songs'] as $song) {
                        if (($song['id'] ?? '') === $songIdParam && ($song['filename'] ?? '') === $fileParam) {
                            $matchedAny = true;
                            if (!array_key_exists('allowDownloads', $pl) || $pl['allowDownloads']) {
                                $allowed = true;
                                $safeTitle = preg_replace('/[^a-zA-Z0-9äöüÄÖÜß _.-]/u', '_', (string)($song['title'] ?? 'song'));
                                $safeTitle = trim((string)$safeTitle, " ._");
                                if ($safeTitle !== '') {
                                    $downloadName = $safeTitle . '.' . $ext;
                                }
                            }
                            break 2;
                        }
                    }
                }
            }
        }

        if (!$matchedAny) {
            foreach ($decoded as $pl) {
                if (!empty($pl['songs']) && is_array($pl['songs'])) {
                    foreach ($pl['songs'] as $song) {
                        if (($song['filename'] ?? '') === $fileParam) {
                            $matchedAny = true;
                            if (!array_key_exists('allowDownloads', $pl) || $pl['allowDownloads']) {
                                $allowed = true;
                                $safeTitle = preg_replace('/[^a-zA-Z0-9äöüÄÖÜß _.-]/u', '_', (string)($song['title'] ?? 'song'));
                                $safeTitle = trim((string)$safeTitle, " ._");
                                if ($safeTitle !== '') {
                                    $downloadName = $safeTitle . '.' . $ext;
                                }
                                break 2;
                            }
                        }
                    }
                }
            }
        }

        if ($matchedAny && !$allowed) {
            http_response_code(403);
            exit('Downloads are disabled for this playlist');
        }
    }
}

$ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
$mimeMap = [
    'mp3' => 'audio/mpeg',
    'm4a' => 'audio/mp4',
    'ogg' => 'audio/ogg',
];
$mime = $mimeMap[$ext] ?? 'application/octet-stream';
$size = filesize($fullPath);

header('X-Robots-Tag: noindex, nofollow');
header('Content-Type: ' . $mime);
header('Accept-Ranges: bytes');
header('Cache-Control: public, max-age=604800');

if ($download) {
    $asciiFallback = preg_replace('/[^a-zA-Z0-9._-]/', '_', $downloadName);
    header('Content-Disposition: attachment; filename="' . $asciiFallback . '"; filename*=UTF-8\'\'' . rawurlencode($downloadName));
    header('Content-Length: ' . $size);
    readfile($fullPath);
    exit;
}

$start = 0;
$end = $size - 1;
$length = $size;

if (isset($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/i', $_SERVER['HTTP_RANGE'], $matches)) {
    $rStart = $matches[1] !== '' ? (int)$matches[1] : 0;
    $rEnd = $matches[2] !== '' ? (int)$matches[2] : $end;
    if ($rStart > $rEnd || $rStart >= $size) {
        http_response_code(416);
        header('Content-Range: bytes */' . $size);
        exit;
    }
    $start = $rStart;
    $end = min($rEnd, $size - 1);
    $length = $end - $start + 1;
    http_response_code(206);
    header("Content-Range: bytes {$start}-{$end}/{$size}");
}

header('Content-Length: ' . $length);

$fp = fopen($fullPath, 'rb');
if (!$fp) {
    http_response_code(500);
    exit;
}

fseek($fp, $start);
$remaining = $length;
$chunkSize = 65536;
while ($remaining > 0 && !feof($fp)) {
    $read = min($chunkSize, $remaining);
    echo fread($fp, $read);
    $remaining -= $read;
    if (connection_aborted()) {
        break;
    }
}
fclose($fp);
