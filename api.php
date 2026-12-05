<?php
declare(strict_types=1);

// VolDApp — Portable JSON-backed PHP API (No SQL required)
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

session_set_cookie_params([
    'lifetime' => 86400 * 14,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');

$baseDir = __DIR__;
$dataDir = $baseDir . DIRECTORY_SEPARATOR . 'data';
$coversDir = $dataDir . DIRECTORY_SEPARATOR . 'covers';
$musicDir = $dataDir . DIRECTORY_SEPARATOR . 'music';

foreach ([$dataDir, $coversDir, $musicDir] as $dir) {
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
}

$configFile = $dataDir . DIRECTORY_SEPARATOR . 'config.json';
$playlistsFile = $dataDir . DIRECTORY_SEPARATOR . 'playlists.json';
$tagsFile = $dataDir . DIRECTORY_SEPARATOR . 'tags.json';
$sharesFile = $dataDir . DIRECTORY_SEPARATOR . 'shares.json';
$langFile = $dataDir . DIRECTORY_SEPARATOR . 'lang.json';

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
}

function respond(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJson(string $file, $default) {
    if (!is_file($file)) {
        return $default;
    }
    $fp = fopen($file, 'rb');
    if (!$fp) return $default;
    flock($fp, LOCK_SH);
    $content = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    if (!$content) return $default;
    $decoded = json_decode($content, true);
    return $decoded !== null ? $decoded : $default;
}

function writeJson(string $file, $data): void {
    $tmp = $file . '.tmp.' . bin2hex(random_bytes(4));
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        respond(['error' => 'JSON-Serialisierung fehlgeschlagen.'], 500);
    }
    $fp = fopen($tmp, 'wb');
    if (!$fp) {
        respond(['error' => 'Keine Schreibrechte im data/-Ordner.'], 500);
    }
    flock($fp, LOCK_EX);
    fwrite($fp, $json);
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    rename($tmp, $file);
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function genId(string $prefix = ''): string {
    return $prefix . bin2hex(random_bytes(6));
}

function isAdmin(): bool {
    return !empty($_SESSION['sv_admin']) && $_SESSION['sv_admin'] === true;
}

function requireAdmin(): void {
    if (!isAdmin()) {
        respond(['error' => 'Admin-Login erforderlich.'], 401);
    }
    $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($headerToken) || !hash_equals((string)$_SESSION['csrf_token'], $headerToken)) {
        respond(['error' => 'Ungueltiges Sicherheitstoken. Bitte Seite neu laden.'], 403);
    }
}

function saveBase64Png(string $dataUrl, string $coversDir, string $prefix = 'cov_'): string {
    if (!preg_match('/^data:image\/png;base64,([A-Za-z0-9+\/=]+)$/', $dataUrl, $m)) {
        return '';
    }
    $bin = base64_decode($m[1], true);
    if ($bin === false || strlen($bin) < 16 || strlen($bin) > 4 * 1024 * 1024) {
        return '';
    }
    // Validate PNG magic bytes
    if (substr($bin, 0, 8) !== "\x89PNG\r\n\x1a\n") {
        return '';
    }
    $filename = $prefix . bin2hex(random_bytes(8)) . '.png';
    file_put_contents($coversDir . DIRECTORY_SEPARATOR . $filename, $bin);
    return $filename;
}

function deleteFileSafe(string $dir, string $filename): void {
    if ($filename === '') return;
    $clean = basename($filename);
    $realDir = realpath($dir);
    $target = realpath($dir . DIRECTORY_SEPARATOR . $clean);
    if ($realDir && $target && strpos($target, $realDir . DIRECTORY_SEPARATOR) === 0 && is_file($target)) {
        @unlink($target);
    }
}

function isMusicFileReferenced(array $playlists, string $filename): bool {
    if ($filename === '') return false;
    $clean = basename($filename);
    foreach ($playlists as $pl) {
        foreach (($pl['songs'] ?? []) as $s) {
            $sf = (string)($s['filename'] ?? '');
            if ($sf !== '' && basename($sf) === $clean) return true;
        }
    }
    return false;
}

function isCoverFileReferenced(array $playlists, string $filename): bool {
    if ($filename === '') return false;
    $clean = basename($filename);
    foreach ($playlists as $pl) {
        $pc = (string)($pl['cover'] ?? '');
        if ($pc !== '' && basename($pc) === $clean) return true;
        foreach (($pl['songs'] ?? []) as $s) {
            $sc = (string)($s['cover'] ?? '');
            if ($sc !== '' && basename($sc) === $clean) return true;
        }
    }
    return false;
}

function deleteMusicIfUnused(array $playlists, string $musicDir, string $filename): void {
    if ($filename === '') return;
    if (!isMusicFileReferenced($playlists, $filename)) {
        deleteFileSafe($musicDir, $filename);
    }
}

function deleteCoverIfUnused(array $playlists, string $coversDir, string $filename): void {
    if ($filename === '') return;
    if (!isCoverFileReferenced($playlists, $filename)) {
        deleteFileSafe($coversDir, $filename);
    }
}

function cloneSongForPlaylist(array $song, string $targetPlaylistId, int $order, string $musicDir, string $coversDir): ?array {
    $rawAudio = (string)($song['filename'] ?? '');
    $cleanAudio = $rawAudio !== '' ? basename($rawAudio) : '';
    $realMusicDir = realpath($musicDir);
    $srcPath = $cleanAudio !== '' ? realpath($musicDir . DIRECTORY_SEPARATOR . $cleanAudio) : false;
    if (!$realMusicDir || !$srcPath || strpos($srcPath, $realMusicDir . DIRECTORY_SEPARATOR) !== 0 || !is_file($srcPath)) {
        return null;
    }
    $newSongId = genId('s_');
    return [
        'id' => $newSongId,
        'playlistId' => $targetPlaylistId,
        'title' => (string)($song['title'] ?? ''),
        'filename' => $cleanAudio,
        'originalName' => (string)($song['originalName'] ?? $cleanAudio),
        'duration' => (int)($song['duration'] ?? 0),
        'cover' => (string)($song['cover'] ?? ''),
        'coverSeed' => (string)($song['coverSeed'] ?? ($newSongId . '|' . gmdate('c'))),
        'tags' => is_array($song['tags'] ?? null) ? array_values(array_map('strval', $song['tags'])) : [],
        'plays' => 0,
        'createdAt' => gmdate('c'),
        'order' => $order,
    ];
}

// Fallback binary audio duration estimation (MP3 / OGG / M4A) when metadata is absent
function estimateAudioDuration(string $path, string $ext): int {
    $size = filesize($path);
    if (!$size || $size < 128) return 0;

    if ($ext === 'ogg') {
        // Read sample rate from Vorbis identification header and last OggS page granule position
        $fp = fopen($path, 'rb');
        if (!$fp) return 0;
        $head = fread($fp, 4096);
        $sampleRate = 44100;
        $pos = strpos($head, "\x01vorbis");
        if ($pos !== false && strlen($head) >= $pos + 16) {
            $unpacked = unpack('Vrate', substr($head, $pos + 12, 4));
            if (!empty($unpacked['rate']) && $unpacked['rate'] > 0) {
                $sampleRate = (int)$unpacked['rate'];
            }
        }
        $tailOffset = max(0, $size - 65536);
        fseek($fp, $tailOffset);
        $tail = fread($fp, 65536);
        fclose($fp);
        $lastPos = strrpos($tail, 'OggS');
        if ($lastPos !== false && strlen($tail) >= $lastPos + 14) {
            $gran = unpack('Vlow/Vhigh', substr($tail, $lastPos + 6, 8));
            $granule = ($gran['high'] * 4294967296) + $gran['low'];
            if ($granule > 0 && $sampleRate > 0) {
                return (int)round($granule / $sampleRate);
            }
        }
        return (int)round(($size * 8) / 160000);
    }

    if ($ext === 'm4a') {
        $fp = fopen($path, 'rb');
        if (!$fp) return 0;
        $chunk = fread($fp, min($size, 262144));
        $mvhdPos = strpos($chunk, 'mvhd');
        if ($mvhdPos === false && $size > 262144) {
            fseek($fp, max(0, $size - 262144));
            $chunk = fread($fp, 262144);
            $mvhdPos = strpos($chunk, 'mvhd');
        }
        fclose($fp);
        if ($mvhdPos !== false && strlen($chunk) >= $mvhdPos + 28) {
            $ver = ord($chunk[$mvhdPos + 4]);
            if ($ver === 0) {
                $u = unpack('Nts/Ndur', substr($chunk, $mvhdPos + 16, 8));
                if (!empty($u['ts']) && $u['ts'] > 0) {
                    return (int)round($u['dur'] / $u['ts']);
                }
            }
        }
        return (int)round(($size * 8) / 192000);
    }

    if ($ext === 'mp3') {
        $fp = fopen($path, 'rb');
        if (!$fp) return 0;
        $head = fread($fp, min($size, 65536));
        fclose($fp);
        $offset = 0;
        if (substr($head, 0, 3) === 'ID3' && strlen($head) >= 10) {
            $b6 = ord($head[6]);
            $b7 = ord($head[7]);
            $b8 = ord($head[8]);
            $b9 = ord($head[9]);
            $offset = 10 + (($b6 & 0x7f) << 21 | ($b7 & 0x7f) << 14 | ($b8 & 0x7f) << 7 | ($b9 & 0x7f));
        }
        $audioBytes = max(0, $size - $offset);
        // Find first MPEG1 Layer III sync frame
        $bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
        $bitrateKbps = 192;
        $scanStart = min($offset, max(0, strlen($head) - 4));
        for ($i = $scanStart; $i < strlen($head) - 4; $i++) {
            $b1 = ord($head[$i]);
            $b2 = ord($head[$i + 1]);
            if ($b1 === 0xFF && ($b2 & 0xE0) === 0xE0) {
                $b3 = ord($head[$i + 2]);
                $idx = ($b3 >> 4) & 0x0F;
                if ($bitrates[$idx] > 0) {
                    $bitrateKbps = $bitrates[$idx];
                    break;
                }
            }
        }
        return (int)round(($audioBytes * 8) / ($bitrateKbps * 1000));
    }

    return 0;
}

$action = isset($_GET['action']) && is_string($_GET['action']) ? $_GET['action'] : 'state';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Initialize default files if missing
if (!is_file($playlistsFile)) writeJson($playlistsFile, []);
if (!is_file($tagsFile)) {
    writeJson($tagsFile, [
        ['id' => 'tag_rock', 'name' => 'Rock', 'color' => '#ff2e93'],
        ['id' => 'tag_edm', 'name' => 'EDM', 'color' => '#ffb32c'],
        ['id' => 'tag_synth', 'name' => 'Synthwave', 'color' => '#9b2cff'],
        ['id' => 'tag_chill', 'name' => 'Chill', 'color' => '#38bdf8'],
    ]);
}
if (!is_file($sharesFile)) writeJson($sharesFile, []);

function dirBytes(string $dir, bool $skipSubdirs = false): int {
    $total = 0;
    if (!is_dir($dir)) return 0;
    $items = scandir($dir);
    if (!is_array($items)) return 0;
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') continue;
        $full = $dir . DIRECTORY_SEPARATOR . $item;
        if (is_dir($full)) {
            if (!$skipSubdirs) $total += dirBytes($full, false);
        } elseif (is_file($full)) {
            $sz = @filesize($full);
            if ($sz !== false) $total += (int)$sz;
        }
    }
    return $total;
}

function readLangBundle(string $langFile): array {
    $bundle = readJson($langFile, null);
    if (is_array($bundle) && !empty($bundle)) {
        return $bundle;
    }
    return [
        'en' => ['_label' => 'English'],
        'de' => ['_label' => 'Deutsch'],
    ];
}

$allowedThemes = ['midnight', 'abyss', 'ember'];
$config = readJson($configFile, null);
$setupRequired = !is_array($config) || empty($config['username']) || empty($config['passwordHash']);

// 1. STATE (Public read)
if ($action === 'state' && $method === 'GET') {
    $allPlaylists = readJson($playlistsFile, []);
    usort($allPlaylists, fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
    foreach ($allPlaylists as &$pl) {
        $pl['allowDownloads'] = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
        $pl['isPrivate'] = !empty($pl['isPrivate']);
        if (!isset($pl['songs']) || !is_array($pl['songs'])) $pl['songs'] = [];
        usort($pl['songs'], fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
    }
    unset($pl);
    $playlists = isAdmin() ? $allPlaylists : array_values(array_filter($allPlaylists, fn($p) => empty($p['isPrivate'])));

    $tags = readJson($tagsFile, []);
    $allShares = readJson($sharesFile, []);
    $shares = isAdmin() ? $allShares : [];
    $theme = (is_array($config) && !empty($config['theme']) && in_array($config['theme'], $allowedThemes, true))
        ? $config['theme']
        : 'midnight';

    $langBundle = readLangBundle($langFile);
    $availableLanguages = [];
    foreach ($langBundle as $code => $dict) {
        if (!is_array($dict)) continue;
        $availableLanguages[] = [
            'code' => (string)$code,
            'label' => isset($dict['_label']) ? (string)$dict['_label'] : strtoupper((string)$code),
        ];
    }
    $cfgLang = (is_array($config) && !empty($config['language'])) ? (string)$config['language'] : 'en';
    $language = isset($langBundle[$cfgLang]) ? $cfgLang : (isset($langBundle['en']) ? 'en' : (string)(array_key_first($langBundle) ?? 'en'));
    $enFallback = is_array($langBundle['en'] ?? null) ? $langBundle['en'] : [];
    $activeDict = is_array($langBundle[$language] ?? null) ? $langBundle[$language] : [];
    $translations = array_merge($enFallback, $activeDict);

    $stats = null;
    if (isAdmin()) {
        $songCount = 0;
        foreach ($allPlaylists as $pl) {
            $songCount += count($pl['songs'] ?? []);
        }
        $songsBytes = dirBytes($musicDir, false);
        $coversBytes = dirBytes($coversDir, false);
        $dataBytes = dirBytes($dataDir, true);
        $stats = [
            'playlistCount' => count($allPlaylists),
            'songCount' => $songCount,
            'tagCount' => count($tags),
            'shareCount' => count($allShares),
            'songsBytes' => $songsBytes,
            'coversBytes' => $coversBytes,
            'dataBytes' => $dataBytes,
            'totalBytes' => $songsBytes + $coversBytes + $dataBytes,
        ];
    }

    if (
        is_array($config)
        && isset($config['siteTitle'])
        && in_array(strtolower(trim((string)$config['siteTitle'])), ['soundvault', 'ampgrid'], true)
    ) {
        $config['siteTitle'] = 'VolDApp';
        writeJson($configFile, $config);
    }

    respond([
        'siteTitle' => $config['siteTitle'] ?? 'VolDApp',
        'theme' => $theme,
        'language' => $language,
        'availableLanguages' => $availableLanguages,
        'translations' => $translations,
        'setupRequired' => $setupRequired,
        'isAdmin' => isAdmin(),
        'adminUsername' => isAdmin() ? ($config['username'] ?? '') : null,
        'stats' => $stats,
        'csrfToken' => $_SESSION['csrf_token'],
        'playlists' => $playlists,
        'tags' => $tags,
        'shares' => $shares,
    ]);
}

// 2a. PUBLIC DIRECT PLAYLIST FETCH (supports private/unlisted playlists via direct link)
if ($action === 'get_playlist' && $method === 'GET') {
    $plId = isset($_GET['id']) && is_string($_GET['id']) ? $_GET['id'] : '';
    $allPlaylists = readJson($playlistsFile, []);
    foreach ($allPlaylists as $pl) {
        if (($pl['id'] ?? '') === $plId) {
            $pl['allowDownloads'] = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
            $pl['isPrivate'] = !empty($pl['isPrivate']);
            if (!isset($pl['songs']) || !is_array($pl['songs'])) $pl['songs'] = [];
            usort($pl['songs'], fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
            respond(['playlist' => $pl]);
        }
    }
    respond(['error' => 'Playlist not found.'], 404);
}

// 2b. PUBLIC DIRECT SONG FETCH (supports songs inside private/unlisted playlists via direct link)
if ($action === 'get_song' && $method === 'GET') {
    $songId = isset($_GET['id']) && is_string($_GET['id']) ? $_GET['id'] : '';
    $allPlaylists = readJson($playlistsFile, []);
    foreach ($allPlaylists as $pl) {
        $songs = isset($pl['songs']) && is_array($pl['songs']) ? $pl['songs'] : [];
        usort($songs, fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
        $plAllows = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
        $plPrivate = !empty($pl['isPrivate']);
        $hidePlaylist = $plPrivate && !isAdmin();
        foreach ($songs as $s) {
            if (($s['id'] ?? '') === $songId) {
                $s['allowDownloads'] = $plAllows;
                $s['playlistName'] = $hidePlaylist ? '' : (string)($pl['name'] ?? '');
                if ($hidePlaylist) {
                    $s['playlistId'] = '';
                    $safePlaylist = [
                        'id' => '',
                        'name' => '',
                        'cover' => '',
                        'coverSeed' => '',
                        'createdAt' => (string)($pl['createdAt'] ?? ''),
                        'order' => 0,
                        'allowDownloads' => $plAllows,
                        'isPrivate' => true,
                        'songs' => [$s],
                    ];
                    respond(['song' => $s, 'playlist' => $safePlaylist]);
                }
                $pl['allowDownloads'] = $plAllows;
                $pl['isPrivate'] = $plPrivate;
                $pl['songs'] = $songs;
                respond(['song' => $s, 'playlist' => $pl]);
            }
        }
    }
    respond(['error' => 'Song not found.'], 404);
}

// 2c. PUBLIC SHARE FETCH (resolves songs including from private playlists with per-playlist download flags)
if ($action === 'get_share' && $method === 'GET') {
    $shareId = isset($_GET['id']) && is_string($_GET['id']) ? $_GET['id'] : '';
    $shares = readJson($sharesFile, []);
    $found = null;
    foreach ($shares as $s) {
        if (($s['id'] ?? '') === $shareId) {
            $found = $s;
            break;
        }
    }
    if (!$found) {
        respond(['error' => 'Shared playlist not found.'], 404);
    }
    $allPlaylists = readJson($playlistsFile, []);
    $songById = [];
    foreach ($allPlaylists as $pl) {
        $plAllows = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
        $hidePlaylist = !empty($pl['isPrivate']) && !isAdmin();
        $plName = $hidePlaylist ? '' : (string)($pl['name'] ?? '');
        foreach (($pl['songs'] ?? []) as $s) {
            if ($hidePlaylist) $s['playlistId'] = '';
            $s['allowDownloads'] = $plAllows;
            $s['playlistName'] = $plName;
            $songById[(string)($s['id'] ?? '')] = $s;
        }
    }
    $resolvedSongs = [];
    foreach (($found['songIds'] ?? []) as $sid) {
        if (isset($songById[$sid])) {
            $resolvedSongs[] = $songById[$sid];
        }
    }
    respond(['share' => $found, 'songs' => $resolvedSongs]);
}

// 3. FIRST-RUN SETUP
if ($action === 'setup' && $method === 'POST') {
    if (!$setupRequired) {
        respond(['error' => 'Initial setup has already been completed.'], 403);
    }
    $body = getJsonBody();
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    $siteTitle = trim((string)($body['siteTitle'] ?? 'VolDApp'));

    if ($username === '' || $password === '') {
        respond(['error' => 'Username and password cannot be empty.'], 400);
    }
    if ($siteTitle === '') $siteTitle = 'VolDApp';

    $newConfig = [
        'siteTitle' => $siteTitle,
        'theme' => 'midnight',
        'language' => 'en',
        'username' => $username,
        'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
        'createdAt' => gmdate('c'),
    ];
    writeJson($configFile, $newConfig);
    session_regenerate_id(true);
    $_SESSION['sv_admin'] = true;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));

    respond(['ok' => true, 'csrfToken' => $_SESSION['csrf_token']]);
}

// 4. LOGIN
if ($action === 'login' && $method === 'POST') {
    if ($setupRequired) {
        respond(['error' => 'Bitte zuerst die Ersteinrichtung abschliessen.'], 400);
    }
    $body = getJsonBody();
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');

    $validUser = hash_equals((string)$config['username'], $username);
    $validPass = password_verify($password, (string)$config['passwordHash']);
    if (!$validUser || !$validPass) {
        usleep(250000);
        respond(['error' => 'Benutzername oder Passwort falsch.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['sv_admin'] = true;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    respond(['ok' => true, 'csrfToken' => $_SESSION['csrf_token']]);
}

// 5. LOGOUT
if ($action === 'logout' && $method === 'POST') {
    $_SESSION['sv_admin'] = false;
    session_regenerate_id(true);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    respond(['ok' => true]);
}

// 6. INCREMENT PLAY COUNT (Public)
if ($action === 'play' && $method === 'POST') {
    $body = getJsonBody();
    $songId = (string)($body['songId'] ?? '');
    if ($songId === '') respond(['error' => 'songId fehlt'], 400);

    $playlists = readJson($playlistsFile, []);
    $updated = false;
    foreach ($playlists as &$pl) {
        foreach ($pl['songs'] as &$song) {
            if (($song['id'] ?? '') === $songId) {
                $song['plays'] = (int)($song['plays'] ?? 0) + 1;
                $updated = true;
                break 2;
            }
        }
    }
    unset($pl, $song);
    if ($updated) writeJson($playlistsFile, $playlists);
    respond(['ok' => $updated]);
}

// ---- ADMIN-ONLY ROUTES BELOW ----

if ($action === 'update_settings' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $siteTitle = trim((string)($body['siteTitle'] ?? ($config['siteTitle'] ?? 'VolDApp')));
    if ($siteTitle !== '') {
        $config['siteTitle'] = $siteTitle;
    }
    if (isset($body['theme']) && in_array((string)$body['theme'], $allowedThemes, true)) {
        $config['theme'] = (string)$body['theme'];
    }
    if (isset($body['language']) && is_string($body['language'])) {
        $langBundle = readLangBundle($langFile);
        $reqLang = trim($body['language']);
        if (isset($langBundle[$reqLang])) {
            $config['language'] = $reqLang;
        }
    }

    $changeCreds = !empty($body['newUsername']) || (isset($body['newPassword']) && $body['newPassword'] !== '');
    if ($changeCreds) {
        $currentPassword = (string)($body['currentPassword'] ?? '');
        if (!password_verify($currentPassword, (string)$config['passwordHash'])) {
            respond(['error' => 'Current password is incorrect.'], 401);
        }
        $newUsername = trim((string)($body['newUsername'] ?? ''));
        if ($newUsername !== '') {
            $config['username'] = $newUsername;
        }
        if (isset($body['newPassword']) && $body['newPassword'] !== '') {
            $config['passwordHash'] = password_hash((string)$body['newPassword'], PASSWORD_DEFAULT);
        }
    }

    writeJson($configFile, $config);
    respond([
        'ok' => true,
        'siteTitle' => $config['siteTitle'],
        'theme' => (isset($config['theme']) && in_array($config['theme'], $allowedThemes, true)) ? $config['theme'] : 'midnight',
        'language' => (string)($config['language'] ?? 'en'),
        'username' => $config['username'],
    ]);
}

if ($action === 'create_playlist' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $name = trim((string)($body['name'] ?? ''));
    if ($name === '') respond(['error' => 'Playlist name missing.'], 400);

    $playlists = readJson($playlistsFile, []);
    $maxOrder = -1;
    foreach ($playlists as $pl) {
        if (($pl['order'] ?? 0) > $maxOrder) $maxOrder = (int)$pl['order'];
    }

    $id = genId('pl_');
    $seed = (string)($body['coverSeed'] ?? ($id . '|' . $name . '|' . microtime(true)));
    $coverFile = saveBase64Png((string)($body['coverPng'] ?? ''), $coversDir, 'pl_');

    $newPlaylist = [
        'id' => $id,
        'name' => $name,
        'cover' => $coverFile,
        'coverSeed' => $seed,
        'createdAt' => gmdate('c'),
        'order' => $maxOrder + 1,
        'allowDownloads' => array_key_exists('allowDownloads', $body) ? (bool)$body['allowDownloads'] : true,
        'isPrivate' => array_key_exists('isPrivate', $body) ? (bool)$body['isPrivate'] : false,
        'songs' => [],
    ];
    $playlists[] = $newPlaylist;
    writeJson($playlistsFile, $playlists);
    respond(['playlist' => $newPlaylist], 201);
}

if ($action === 'update_playlist' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $id = (string)($body['id'] ?? '');
    $playlists = readJson($playlistsFile, []);
    $found = null;
    $oldCover = '';
    foreach ($playlists as &$pl) {
        if (($pl['id'] ?? '') === $id) {
            if (isset($body['name']) && trim((string)$body['name']) !== '') {
                $pl['name'] = trim((string)$body['name']);
            }
            if (array_key_exists('allowDownloads', $body) && is_bool($body['allowDownloads'])) {
                $pl['allowDownloads'] = $body['allowDownloads'];
            }
            if (array_key_exists('isPrivate', $body) && is_bool($body['isPrivate'])) {
                $pl['isPrivate'] = $body['isPrivate'];
            }
            if (!empty($body['coverPng'])) {
                $newCover = saveBase64Png((string)$body['coverPng'], $coversDir, 'pl_');
                if ($newCover !== '') {
                    $oldCover = (string)($pl['cover'] ?? '');
                    $pl['cover'] = $newCover;
                    if (!empty($body['coverSeed'])) $pl['coverSeed'] = (string)$body['coverSeed'];
                }
            }
            $pl['allowDownloads'] = !array_key_exists('allowDownloads', $pl) || (bool)$pl['allowDownloads'];
            $pl['isPrivate'] = !empty($pl['isPrivate']);
            $found = $pl;
            break;
        }
    }
    unset($pl);
    if (!$found) respond(['error' => 'Playlist not found.'], 404);
    writeJson($playlistsFile, $playlists);
    if ($oldCover !== '') deleteCoverIfUnused($playlists, $coversDir, $oldCover);
    respond(['playlist' => $found]);
}

if ($action === 'duplicate_playlist' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $sourceId = (string)($body['id'] ?? '');
    $playlists = readJson($playlistsFile, []);
    $source = null;
    $maxOrder = -1;
    foreach ($playlists as $pl) {
        if (($pl['order'] ?? 0) > $maxOrder) $maxOrder = (int)$pl['order'];
        if (($pl['id'] ?? '') === $sourceId) $source = $pl;
    }
    if (!$source) respond(['error' => 'Playlist not found.'], 404);

    $requestedName = trim((string)($body['name'] ?? ''));
    $newName = $requestedName !== '' ? $requestedName : ((string)$source['name'] . ' (Copy)');
    $newId = genId('pl_');

    $orderedSongs = is_array($source['songs'] ?? null) ? $source['songs'] : [];
    usort($orderedSongs, fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
    $clonedSongs = [];
    foreach ($orderedSongs as $idx => $song) {
        $cloned = cloneSongForPlaylist($song, $newId, (int)$idx, $musicDir, $coversDir);
        if ($cloned !== null) $clonedSongs[] = $cloned;
    }

    $duplicated = [
        'id' => $newId,
        'name' => $newName,
        'cover' => (string)($source['cover'] ?? ''),
        'coverSeed' => (string)($source['coverSeed'] ?? ($newId . '|' . $newName . '|' . microtime(true))),
        'createdAt' => gmdate('c'),
        'order' => $maxOrder + 1,
        'allowDownloads' => !array_key_exists('allowDownloads', $source) || (bool)$source['allowDownloads'],
        'isPrivate' => !empty($source['isPrivate']),
        'songs' => $clonedSongs,
    ];

    $playlists[] = $duplicated;
    writeJson($playlistsFile, $playlists);
    respond(['playlist' => $duplicated], 201);
}

if ($action === 'delete_playlist' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $id = (string)($body['id'] ?? '');
    $playlists = readJson($playlistsFile, []);
    $remaining = [];
    $deletedSongIds = [];
    $candidateMusic = [];
    $candidateCovers = [];
    foreach ($playlists as $pl) {
        if (($pl['id'] ?? '') === $id) {
            if (!empty($pl['cover'])) $candidateCovers[(string)$pl['cover']] = true;
            foreach ($pl['songs'] ?? [] as $s) {
                $deletedSongIds[] = $s['id'];
                if (!empty($s['filename'])) $candidateMusic[(string)$s['filename']] = true;
                if (!empty($s['cover'])) $candidateCovers[(string)$s['cover']] = true;
            }
        } else {
            $remaining[] = $pl;
        }
    }
    writeJson($playlistsFile, $remaining);

    foreach (array_keys($candidateMusic) as $mf) {
        deleteMusicIfUnused($remaining, $musicDir, $mf);
    }
    foreach (array_keys($candidateCovers) as $cf) {
        deleteCoverIfUnused($remaining, $coversDir, $cf);
    }

    // Clean deleted song IDs from shares
    if (!empty($deletedSongIds)) {
        $shares = readJson($sharesFile, []);
        foreach ($shares as &$sh) {
            $sh['songIds'] = array_values(array_diff($sh['songIds'] ?? [], $deletedSongIds));
        }
        unset($sh);
        writeJson($sharesFile, $shares);
    }
    respond(['ok' => true]);
}

if ($action === 'reorder_playlists' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $ids = $body['ids'] ?? [];
    if (!is_array($ids)) respond(['error' => 'ids muss ein Array sein.'], 400);
    $orderMap = array_flip($ids);
    $playlists = readJson($playlistsFile, []);
    foreach ($playlists as &$pl) {
        if (isset($orderMap[$pl['id']])) {
            $pl['order'] = (int)$orderMap[$pl['id']];
        }
    }
    unset($pl);
    usort($playlists, fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
    writeJson($playlistsFile, $playlists);
    respond(['ok' => true]);
}

if ($action === 'upload_song' && $method === 'POST') {
    requireAdmin();
    $playlistId = (string)($_POST['playlistId'] ?? '');
    if ($playlistId === '' || empty($_FILES['audio'])) {
        respond(['error' => 'Playlist-ID oder Audio-Datei fehlt.'], 400);
    }

    $file = $_FILES['audio'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        respond(['error' => 'Upload-Fehler (Code ' . (int)$file['error'] . ').'], 400);
    }

    $origName = (string)($file['name'] ?? 'track.mp3');
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    if (!in_array($ext, ['mp3', 'm4a', 'ogg'], true)) {
        respond(['error' => 'Nur MP3, M4A und OGG Dateien sind erlaubt.'], 400);
    }

    $playlists = readJson($playlistsFile, []);
    $targetIdx = -1;
    foreach ($playlists as $idx => $pl) {
        if (($pl['id'] ?? '') === $playlistId) {
            $targetIdx = $idx;
            break;
        }
    }
    if ($targetIdx === -1) respond(['error' => 'Playlist nicht gefunden.'], 404);

    $songId = genId('s_');
    $storedFilename = $songId . '.' . $ext;
    $destPath = $musicDir . DIRECTORY_SEPARATOR . $storedFilename;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        respond(['error' => 'Datei konnte nicht im music/-Ordner gespeichert werden.'], 500);
    }

    $duration = isset($_POST['duration']) ? (int)round((float)$_POST['duration']) : 0;
    if ($duration <= 0) {
        $duration = estimateAudioDuration($destPath, $ext);
    }

    $title = trim((string)($_POST['title'] ?? ''));
    if ($title === '') {
        $title = trim((string)pathinfo($origName, PATHINFO_FILENAME));
    }

    $coverSeed = (string)($_POST['coverSeed'] ?? ($origName . '|' . gmdate('c')));
    $coverFile = saveBase64Png((string)($_POST['coverPng'] ?? ''), $coversDir, 's_');

    // Append strictly to the bottom of the playlist
    $maxOrder = -1;
    foreach ($playlists[$targetIdx]['songs'] as $s) {
        if (($s['order'] ?? 0) > $maxOrder) $maxOrder = (int)$s['order'];
    }

    $newSong = [
        'id' => $songId,
        'playlistId' => $playlistId,
        'title' => $title,
        'filename' => $storedFilename,
        'originalName' => $origName,
        'duration' => $duration,
        'cover' => $coverFile,
        'coverSeed' => $coverSeed,
        'tags' => [],
        'plays' => 0,
        'createdAt' => gmdate('c'),
        'order' => $maxOrder + 1,
    ];

    $playlists[$targetIdx]['songs'][] = $newSong;
    writeJson($playlistsFile, $playlists);
    respond(['song' => $newSong], 201);
}

if ($action === 'bulk_song_tags' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $songIds = isset($body['songIds']) && is_array($body['songIds']) ? array_values(array_unique(array_map('strval', $body['songIds']))) : [];
    $tagIds = isset($body['tagIds']) && is_array($body['tagIds']) ? array_values(array_unique(array_map('strval', $body['tagIds']))) : [];
    $mode = (($body['mode'] ?? 'add') === 'remove') ? 'remove' : 'add';

    if (count($songIds) === 0 || count($tagIds) === 0) {
        respond(['error' => 'Songs and tags are required.'], 400);
    }

    $songMap = array_flip($songIds);
    $tagMap = array_flip($tagIds);
    $playlists = readJson($playlistsFile, []);
    $updatedCount = 0;

    foreach ($playlists as &$pl) {
        foreach ($pl['songs'] as &$s) {
            if (!isset($songMap[$s['id'] ?? ''])) continue;
            $cur = is_array($s['tags'] ?? null) ? array_map('strval', $s['tags']) : [];
            if ($mode === 'add') {
                $s['tags'] = array_values(array_unique(array_merge($cur, $tagIds)));
            } else {
                $s['tags'] = array_values(array_filter($cur, fn($tid) => !isset($tagMap[$tid])));
            }
            $updatedCount++;
        }
    }
    unset($pl, $s);

    if ($updatedCount > 0) {
        writeJson($playlistsFile, $playlists);
    }
    respond(['ok' => true, 'updatedCount' => $updatedCount]);
}

if ($action === 'transfer_songs' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $songIds = isset($body['songIds']) && is_array($body['songIds'])
        ? array_values(array_unique(array_map('strval', $body['songIds'])))
        : [];
    $targetPlaylistId = trim((string)($body['targetPlaylistId'] ?? ''));
    $mode = (($body['mode'] ?? 'move') === 'copy') ? 'copy' : 'move';

    if (count($songIds) === 0 || $targetPlaylistId === '') {
        respond(['error' => 'Songs and target playlist are required.'], 400);
    }

    $playlists = readJson($playlistsFile, []);
    $targetIdx = -1;
    foreach ($playlists as $idx => $pl) {
        if (($pl['id'] ?? '') === $targetPlaylistId) {
            $targetIdx = $idx;
            break;
        }
    }
    if ($targetIdx === -1) respond(['error' => 'Target playlist not found.'], 404);

    $nextOrder = -1;
    foreach (($playlists[$targetIdx]['songs'] ?? []) as $s) {
        if (($s['order'] ?? 0) > $nextOrder) $nextOrder = (int)$s['order'];
    }
    $nextOrder++;

    $transferredCount = 0;

    foreach ($songIds as $sid) {
        $srcPlIdx = -1;
        $srcSongIdx = -1;
        foreach ($playlists as $pIdx => $pl) {
            foreach (($pl['songs'] ?? []) as $sIdx => $s) {
                if (($s['id'] ?? '') === $sid) {
                    $srcPlIdx = $pIdx;
                    $srcSongIdx = $sIdx;
                    break 2;
                }
            }
        }
        if ($srcPlIdx === -1 || $srcSongIdx === -1) continue;

        $song = $playlists[$srcPlIdx]['songs'][$srcSongIdx];
        if ($mode === 'move') {
            if ($srcPlIdx === $targetIdx) continue;
            array_splice($playlists[$srcPlIdx]['songs'], $srcSongIdx, 1);
            $song['playlistId'] = $targetPlaylistId;
            $song['order'] = $nextOrder++;
            $playlists[$targetIdx]['songs'][] = $song;
            $transferredCount++;
        } else {
            $cloned = cloneSongForPlaylist($song, $targetPlaylistId, $nextOrder++, $musicDir, $coversDir);
            if ($cloned !== null) {
                $playlists[$targetIdx]['songs'][] = $cloned;
                $transferredCount++;
            }
        }
    }

    if ($transferredCount > 0) {
        writeJson($playlistsFile, $playlists);
    }
    respond([
        'ok' => true,
        'count' => $transferredCount,
        'mode' => $mode,
        'targetPlaylistId' => $targetPlaylistId,
        'targetPlaylistName' => (string)($playlists[$targetIdx]['name'] ?? ''),
    ]);
}

if ($action === 'update_song' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $songId = (string)($body['id'] ?? '');
    $playlists = readJson($playlistsFile, []);
    $updated = null;
    $oldCover = '';

    foreach ($playlists as &$pl) {
        foreach ($pl['songs'] as &$s) {
            if (($s['id'] ?? '') === $songId) {
                if (isset($body['title']) && trim((string)$body['title']) !== '') {
                    $s['title'] = trim((string)$body['title']);
                }
                if (isset($body['tags']) && is_array($body['tags'])) {
                    $s['tags'] = array_values(array_unique(array_map('strval', $body['tags'])));
                }
                if (!empty($body['coverPng'])) {
                    $newCover = saveBase64Png((string)$body['coverPng'], $coversDir, 's_');
                    if ($newCover !== '') {
                        $oldCover = (string)($s['cover'] ?? '');
                        $s['cover'] = $newCover;
                        if (!empty($body['coverSeed'])) $s['coverSeed'] = (string)$body['coverSeed'];
                    }
                }
                $updated = $s;
                break 2;
            }
        }
    }
    unset($pl, $s);
    if (!$updated) respond(['error' => 'Song not found.'], 404);
    writeJson($playlistsFile, $playlists);
    if ($oldCover !== '') deleteCoverIfUnused($playlists, $coversDir, $oldCover);
    respond(['song' => $updated]);
}

if ($action === 'delete_song' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $songId = (string)($body['id'] ?? '');
    $playlists = readJson($playlistsFile, []);
    $removed = false;
    $removedFilename = '';
    $removedCover = '';

    foreach ($playlists as &$pl) {
        $next = [];
        foreach ($pl['songs'] as $s) {
            if (($s['id'] ?? '') === $songId) {
                $removedFilename = (string)($s['filename'] ?? '');
                $removedCover = (string)($s['cover'] ?? '');
                $removed = true;
            } else {
                $next[] = $s;
            }
        }
        $pl['songs'] = $next;
    }
    unset($pl);
    if ($removed) {
        writeJson($playlistsFile, $playlists);
        if ($removedFilename !== '') deleteMusicIfUnused($playlists, $musicDir, $removedFilename);
        if ($removedCover !== '') deleteCoverIfUnused($playlists, $coversDir, $removedCover);
        $shares = readJson($sharesFile, []);
        foreach ($shares as &$sh) {
            $sh['songIds'] = array_values(array_filter($sh['songIds'] ?? [], fn($id) => $id !== $songId));
        }
        unset($sh);
        writeJson($sharesFile, $shares);
    }
    respond(['ok' => $removed]);
}

if ($action === 'reorder_songs' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $playlistId = (string)($body['playlistId'] ?? '');
    $ids = $body['ids'] ?? [];
    if ($playlistId === '' || !is_array($ids)) respond(['error' => 'Ungueltige Parameter.'], 400);

    $orderMap = array_flip($ids);
    $playlists = readJson($playlistsFile, []);
    foreach ($playlists as &$pl) {
        if (($pl['id'] ?? '') === $playlistId) {
            foreach ($pl['songs'] as &$s) {
                if (isset($orderMap[$s['id']])) {
                    $s['order'] = (int)$orderMap[$s['id']];
                }
            }
            unset($s);
            usort($pl['songs'], fn($a, $b) => ($a['order'] ?? 0) <=> ($b['order'] ?? 0));
            break;
        }
    }
    unset($pl);
    writeJson($playlistsFile, $playlists);
    respond(['ok' => true]);
}

if ($action === 'create_tag' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $name = trim((string)($body['name'] ?? ''));
    $color = (string)($body['color'] ?? '#ff2e93');
    if ($name === '') respond(['error' => 'Tag-Name fehlt.'], 400);
    if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) $color = '#ff2e93';

    $tags = readJson($tagsFile, []);
    $newTag = ['id' => genId('tag_'), 'name' => $name, 'color' => $color];
    $tags[] = $newTag;
    writeJson($tagsFile, $tags);
    respond(['tag' => $newTag], 201);
}

if ($action === 'update_tag' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $id = (string)($body['id'] ?? '');
    $tags = readJson($tagsFile, []);
    $found = null;
    foreach ($tags as &$t) {
        if (($t['id'] ?? '') === $id) {
            if (isset($body['name']) && trim((string)$body['name']) !== '') {
                $t['name'] = trim((string)$body['name']);
            }
            if (isset($body['color']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$body['color'])) {
                $t['color'] = (string)$body['color'];
            }
            $found = $t;
            break;
        }
    }
    unset($t);
    if (!$found) respond(['error' => 'Tag nicht gefunden.'], 404);
    writeJson($tagsFile, $tags);
    respond(['tag' => $found]);
}

if ($action === 'delete_tag' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $id = (string)($body['id'] ?? '');
    $tags = readJson($tagsFile, []);
    $tags = array_values(array_filter($tags, fn($t) => ($t['id'] ?? '') !== $id));
    writeJson($tagsFile, $tags);

    $playlists = readJson($playlistsFile, []);
    foreach ($playlists as &$pl) {
        foreach ($pl['songs'] as &$s) {
            $s['tags'] = array_values(array_filter($s['tags'] ?? [], fn($tid) => $tid !== $id));
        }
    }
    unset($pl, $s);
    writeJson($playlistsFile, $playlists);
    respond(['ok' => true]);
}

if ($action === 'reorder_tags' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $ids = $body['ids'] ?? [];
    if (!is_array($ids) || count($ids) === 0) {
        respond(['error' => 'Ungueltige Tag-Reihenfolge.'], 400);
    }

    $tags = readJson($tagsFile, []);
    $byId = [];
    foreach ($tags as $t) {
        if (isset($t['id'])) {
            $byId[(string)$t['id']] = $t;
        }
    }

    $reordered = [];
    $seen = [];
    foreach ($ids as $rawId) {
        $id = (string)$rawId;
        if (isset($byId[$id]) && !isset($seen[$id])) {
            $seen[$id] = true;
            $reordered[] = $byId[$id];
        }
    }
    foreach ($tags as $t) {
        $id = (string)($t['id'] ?? '');
        if ($id !== '' && !isset($seen[$id])) {
            $reordered[] = $t;
        }
    }

    writeJson($tagsFile, $reordered);
    respond(['ok' => true, 'tags' => $reordered]);
}

if ($action === 'create_share' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $title = trim((string)($body['title'] ?? ''));
    $songIds = $body['songIds'] ?? [];
    if (!is_array($songIds) || count($songIds) === 0) {
        respond(['error' => 'Keine Songs auf dem Merkzettel.'], 400);
    }
    if ($title === '') $title = 'Auswahl (' . gmdate('d.m.Y') . ')';

    $shares = readJson($sharesFile, []);
    $newShare = [
        'id' => bin2hex(random_bytes(5)),
        'title' => $title,
        'songIds' => array_values(array_unique(array_map('strval', $songIds))),
        'createdAt' => gmdate('c'),
    ];
    array_unshift($shares, $newShare);
    writeJson($sharesFile, $shares);
    respond(['share' => $newShare], 201);
}

if ($action === 'delete_share' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    $id = (string)($body['id'] ?? '');
    $shares = readJson($sharesFile, []);
    $shares = array_values(array_filter($shares, fn($sh) => ($sh['id'] ?? '') !== $id));
    writeJson($sharesFile, $shares);
    respond(['ok' => true]);
}

respond(['error' => 'Unbekannte Aktion.'], 404);
