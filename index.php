<?php
declare(strict_types=1);
header('X-Robots-Tag: noindex, nofollow');
$configFile = __DIR__ . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'config.json';
$siteTitle = 'VolDApp';
$theme = 'midnight';
$lang = 'en';
$allowedThemes = ['midnight', 'abyss', 'ember'];
if (is_file($configFile)) {
    $cfg = json_decode((string)file_get_contents($configFile), true);
    if (is_array($cfg)) {
        if (!empty($cfg['siteTitle'])) {
            $loadedTitle = (string)$cfg['siteTitle'];
            $siteTitle = in_array(strtolower(trim($loadedTitle)), ['soundvault', 'ampgrid'], true)
                ? 'VolDApp'
                : $loadedTitle;
        }
        if (!empty($cfg['theme']) && in_array((string)$cfg['theme'], $allowedThemes, true)) {
            $theme = (string)$cfg['theme'];
        }
        if (!empty($cfg['language']) && preg_match('/^[a-zA-Z0-9_-]{2,10}$/', (string)$cfg['language'])) {
            $lang = (string)$cfg['language'];
        }
    }
}
$safeTitle = htmlspecialchars($siteTitle, ENT_QUOTES, 'UTF-8');
$safeTheme = htmlspecialchars($theme, ENT_QUOTES, 'UTF-8');
$safeLang = htmlspecialchars($lang, ENT_QUOTES, 'UTF-8');
$vFav = (string)(@filemtime(__DIR__ . '/assets/favicon.svg') ?: '2');
$vCss = (string)(@filemtime(__DIR__ . '/assets/style.css') ?: '2');
$vGen = (string)(@filemtime(__DIR__ . '/assets/cover-gen.js') ?: '2');
$vApp = (string)(@filemtime(__DIR__ . '/assets/app.js') ?: '2');
?>
<!doctype html>
<html lang="<?php echo $safeLang; ?>" data-theme="<?php echo $safeTheme; ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title><?php echo $safeTitle; ?></title>
  <link rel="icon" type="image/svg+xml" href="./assets/favicon.svg?v=<?php echo $vFav; ?>" />
  <link rel="stylesheet" href="./assets/style.css?v=<?php echo $vCss; ?>" />
</head>
<body>
  <div id="app" class="app-shell">
    <header class="topbar" id="topbar"></header>
    <main class="main-wrap" id="main-content">
      <div class="loading-box">Loading playlists...</div>
    </main>
    <footer class="player-bar hidden" id="player-bar"></footer>
  </div>
  <div id="drawer-root"></div>
  <div id="modal-root"></div>
  <div id="toast-root" class="toast-root"></div>
  <script src="./assets/cover-gen.js?v=<?php echo $vGen; ?>"></script>
  <script src="./assets/app.js?v=<?php echo $vApp; ?>"></script>
</body>
</html>
