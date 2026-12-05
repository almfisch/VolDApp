<?php
declare(strict_types=1);

// Streaming ZIP download for playlist or filtered songs (pure PHP STORE mode, zero external dependencies).
// Enforces per-playlist allowDownloads permissions on the server for every requested song ID.

$baseDir = __DIR__;
$dataMusicDir = realpath($baseDir . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'music');
$legacyMusicDir = realpath($baseDir . DIRECTORY_SEPARATOR . 'music');
$playlistsFile = $baseDir . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'playlists.json';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    exit('Method not allowed');
}

// Parse songIds from JSON POST body or form POST
$rawSongIds = $_POST['songIds'] ?? null;
$rawName = $_POST['name'] ?? 'playlist';

if ($rawSongIds === null) {
    $rawBody = file_get_contents('php://input');
    $jsonBody = $rawBody ? json_decode($rawBody, true) : null;
    if (is_array($jsonBody)) {
        $rawSongIds = $jsonBody['songIds'] ?? null;
        if (isset($jsonBody['name'])) {
            $rawName = (string)$jsonBody['name'];
        }
    }
}

if (is_string($rawSongIds)) {
    $decodedIds = json_decode($rawSongIds, true);
    if (is_array($decodedIds)) {
        $rawSongIds = $decodedIds;
    } else {
        $rawSongIds = array_filter(array_map('trim', explode(',', $rawSongIds)), fn($v) => $v !== '');
    }
}

if (!is_array($rawSongIds) || count($rawSongIds) === 0) {
    http_response_code(400);
    exit('No songs selected');
}

$requestedIds = [];
$seenReq = [];
foreach ($rawSongIds as $id) {
    $sid = trim((string)$id);
    if ($sid === '' || isset($seenReq[$sid])) continue;
    $seenReq[$sid] = true;
    $requestedIds[] = $sid;
    if (count($requestedIds) >= 500) break;
}

if (count($requestedIds) === 0 || !is_file($playlistsFile)) {
    http_response_code(404);
    exit('Not found');
}

$rawPlaylists = file_get_contents($playlistsFile);
$playlists = $rawPlaylists ? json_decode($rawPlaylists, true) : null;
if (!is_array($playlists)) {
    http_response_code(500);
    exit('Invalid library data');
}

$songLookup = [];
foreach ($playlists as $pl) {
    $plAllows = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
    foreach (($pl['songs'] ?? []) as $s) {
        $sid = (string)($s['id'] ?? '');
        if ($sid !== '') {
            $songLookup[$sid] = [
                'song' => $s,
                'allowDownloads' => $plAllows,
            ];
        }
    }
}

function resolveMusicPath(string $filename, $dataMusicDir, $legacyMusicDir): string {
    $clean = basename($filename);
    if ($clean === '' || !preg_match('/^[a-zA-Z0-9._-]+\.(mp3|m4a|ogg)$/i', $clean)) {
        return '';
    }
    foreach ([$dataMusicDir, $legacyMusicDir] as $dir) {
        if (!$dir) continue;
        $candidate = realpath($dir . DIRECTORY_SEPARATOR . $clean);
        if ($candidate && strpos($candidate, $dir . DIRECTORY_SEPARATOR) === 0 && is_file($candidate)) {
            return $candidate;
        }
    }
    return '';
}

$entries = [];
foreach ($requestedIds as $sid) {
    if (!isset($songLookup[$sid])) continue;
    if (!$songLookup[$sid]['allowDownloads']) continue;
    $song = $songLookup[$sid]['song'];
    $fullPath = resolveMusicPath((string)($song['filename'] ?? ''), $dataMusicDir, $legacyMusicDir);
    if ($fullPath === '') continue;
    $ext = strtolower((string)pathinfo($fullPath, PATHINFO_EXTENSION));
    $entries[] = [
        'path' => $fullPath,
        'title' => (string)($song['title'] ?? pathinfo($fullPath, PATHINFO_FILENAME)),
        'ext' => $ext !== '' ? '.' . $ext : '.mp3',
    ];
}

if (count($entries) === 0) {
    http_response_code(403);
    exit('Downloads are disabled for these songs');
}

// Build clean archive filename
$archiveBase = preg_replace('/[\\\\\/:*?"<>|\r\n]+/u', ' ', (string)$rawName);
$archiveBase = trim((string)preg_replace('/\s+/u', ' ', (string)$archiveBase));
if (function_exists('mb_substr')) {
    $archiveBase = mb_substr($archiveBase, 0, 80, 'UTF-8');
} else {
    $archiveBase = substr($archiveBase, 0, 80);
}
if ($archiveBase === '') $archiveBase = 'playlist';
$zipFilename = $archiveBase . '.zip';
$asciiFallback = preg_replace('/[^a-zA-Z0-9._-]/', '_', $zipFilename);

// Pre-compute numbered entry names, sizes, CRC-32, and exact total ZIP byte length
$padLen = count($entries) >= 100 ? 3 : 2;
$usedNames = [];
$prepared = [];
$offset = 0;
$centralDir = '';

foreach ($entries as $idx => $item) {
    $num = str_pad((string)($idx + 1), $padLen, '0', STR_PAD_LEFT);
    $safeTitle = preg_replace('/[\\\\\/:*?"<>|\r\n]+/u', ' ', $item['title']);
    $safeTitle = trim((string)preg_replace('/\s+/u', ' ', (string)$safeTitle));
    if (function_exists('mb_substr')) {
        $safeTitle = mb_substr($safeTitle, 0, 120, 'UTF-8');
    } else {
        $safeTitle = substr($safeTitle, 0, 120);
    }
    if ($safeTitle === '') $safeTitle = 'Track ' . $num;

    $entryName = $num . ' - ' . $safeTitle . $item['ext'];
    $dupCounter = 2;
    while (isset($usedNames[strtolower($entryName)])) {
        $entryName = $num . ' - ' . $safeTitle . ' (' . $dupCounter . ')' . $item['ext'];
        $dupCounter++;
    }
    $usedNames[strtolower($entryName)] = true;

    $size = filesize($item['path']);
    if ($size === false) continue;
    $size = (int)$size;

    // Raw 4-byte little-endian CRC-32 (safe on both 32-bit and 64-bit PHP)
    $crcBin = hash_file('crc32b', $item['path'], true);
    if ($crcBin === false || strlen($crcBin) !== 4) continue;
    $crcRawLE = strrev($crcBin);

    $mtime = filemtime($item['path']) ?: time();
    $dt = getdate($mtime);
    $year = max(1980, (int)$dt['year']);
    $dosTime = (($dt['hours'] & 0x1f) << 11) | (($dt['minutes'] & 0x3f) << 5) | (($dt['seconds'] >> 1) & 0x1f);
    $dosDate = ((($year - 1980) & 0x7f) << 9) | (($dt['mon'] & 0x0f) << 5) | ($dt['mday'] & 0x1f);

    $nameLen = strlen($entryName);
    // Local file header (30 bytes + filename, UTF-8 flag 0x0800, STORE method 0)
    $localHeader =
        "PK\x03\x04" .
        pack('vvvvv', 20, 0x0800, 0, $dosTime, $dosDate) .
        $crcRawLE .
        pack('VVvv', $size, $size, $nameLen, 0) .
        $entryName;

    // Central directory header (46 bytes + filename)
    $centralDir .=
        "PK\x01\x02" .
        pack('vvvvvv', 20, 20, 0x0800, 0, $dosTime, $dosDate) .
        $crcRawLE .
        pack('VVvvvvvVV', $size, $size, $nameLen, 0, 0, 0, 0, 0, $offset) .
        $entryName;

    $prepared[] = [
        'path' => $item['path'],
        'header' => $localHeader,
        'size' => $size,
    ];
    $offset += strlen($localHeader) + $size;
}

if (count($prepared) === 0) {
    http_response_code(404);
    exit('No readable audio files found');
}

$cdSize = strlen($centralDir);
$eocd =
    "PK\x05\x06" .
    pack('vvvvVVv', 0, 0, count($prepared), count($prepared), $cdSize, $offset, 0);

$totalLength = $offset + $cdSize + strlen($eocd);

while (ob_get_level() > 0) {
    @ob_end_clean();
}
@set_time_limit(0);

header('X-Robots-Tag: noindex, nofollow');
header('Content-Type: application/zip');
header('Content-Disposition: attachment; filename="' . $asciiFallback . '"; filename*=UTF-8\'\'' . rawurlencode($zipFilename));
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Content-Length: ' . $totalLength);

foreach ($prepared as $item) {
    echo $item['header'];
    $fp = fopen($item['path'], 'rb');
    if ($fp) {
        while (!feof($fp)) {
            echo fread($fp, 65536);
            if (connection_aborted()) {
                fclose($fp);
                exit;
            }
        }
        fclose($fp);
    }
}

echo $centralDir;
echo $eocd;
