# VolDApp

**VolDApp** is a lightweight, self-hosted private music playlist and song-sharing web app built with plain PHP and JSON flat files — no SQL database, no build step, and **zero external dependencies** (no CDNs, no external JavaScript/CSS libraries, no Google Fonts).

## Features

- **100% Self-Contained & Privacy-Friendly:** Pure PHP, vanilla JavaScript, inline SVG icons, and native system fonts. Makes zero external network requests and sets `noindex, nofollow` headers by default.
- **No Database Required:** All metadata, covers, and audio files live inside the `data/` directory. Backups are as simple as copying one folder.
- **Playlists & Private (Unlisted) Links:** Organize `.mp3`, `.m4a`, and `.ogg` tracks into playlists. Mark individual playlists as **Private** to hide them from the public overview while keeping direct playlist, song, and shortlist share links working.
- **Per-Playlist Download Control:** Enable or disable track downloads independently per playlist, enforced both in the UI and server-side (`HTTP 403`) in `stream.php`.
- **Smart Playback & Direct Links:** Persistent bottom audio player with HTTP Range seeking, shuffle, repeat modes, play counters, and direct shareable URLs for every playlist and song.
- **Tags, Filtering & Bulk Tagging:** Create color-coded tags (editable anytime), filter playlists with `AND` / `OR` logic, and select multiple tracks to bulk-add or remove tags.
- **Flexible Sorting & Ordering:** Reorder playlists and tracks via drag-and-drop, randomize track order, or sort by name/date/duration and save the resulting order as the new default.
- **Shortlist & Virtual Playlists:** Collect tracks across playlists into an admin shortlist and generate clean shareable virtual playlist links.
- **Deterministic Cover Art:** Automatically generates unique 512×512 mathematical PNG covers for every playlist and track right in the browser (regeneratable anytime).
- **Dark Themes & Multilingual UI:** Includes 3 dark themes (*Midnight Pulse*, *Abyss Cyan*, *Ember Obsidian*), system storage stats, and customizable languages via `data/lang.json` (English and German included).

## Requirements

- PHP **7.4 or newer**
- Write permissions on the `data/` directory
- Standard web server (Apache with `.htaccess` or Nginx with equivalent rules blocking direct access to `/data/`)

## Quick Installation

1. Extract the contents of the archive into any folder on your PHP webspace (root domain, subdomain, or subfolder such as `/music/`).
2. Make sure PHP 7.4+ is enabled and the `data/` folder is writable by PHP.
3. Open the URL in your browser and click **Setup Admin** to create your admin username and password (stored securely as a password hash in `data/config.json`).

## Folder Structure

```text
.
├── index.php           # Main web app entry point
├── api.php             # JSON API (playlists, privacy, downloads, songs, tags, shares, auth)
├── stream.php          # Audio streaming with HTTP Range support & per-playlist download guard
├── cover.php           # Generated PNG cover delivery
├── assets/
│   ├── favicon.svg     # Vector app favicon
│   ├── style.css       # Stylesheet & 3 dark themes
│   ├── cover-gen.js    # Deterministic mathematical PNG cover generator
│   └── app.js          # Vanilla JS frontend application
├── data/               # All persistent data (protected from direct web access)
│   ├── .htaccess       # Denies direct HTTP access to data/
│   ├── lang.json       # UI translations (en, de — easily extendable)
│   ├── config.json     # Created on setup (site title, theme, language, admin hash)
│   ├── playlists.json  # Created automatically
│   ├── tags.json       # Created automatically
│   ├── shares.json     # Created automatically
│   ├── covers/         # Generated 512×512 PNG covers
│   └── music/          # Uploaded audio files (.mp3, .m4a, .ogg)
├── .htaccess           # Security headers & directory protection
├── .user.ini           # Raises PHP upload limits (64M file / 128M POST)
├── .gitignore          # Keeps personal data/ files out of Git commits
├── LICENSE.md          # MIT License
└── README.md
```

## Customization & Notes

- **Languages:** Add or edit translations directly in `data/lang.json`. Any new language block you add automatically appears in **Settings → Language**.
- **Upload Limits:** `.user.ini` raises `upload_max_filesize` to `64M` and `post_max_size` to `128M`. If your host enforces separate PHP limits, adjust them in your hosting control panel.
- **Nginx Users:** `.htaccess` applies to Apache. On Nginx, make sure direct access to `/data/` is denied (`location ^~ /data/ { deny all; }`).
- **Backups:** Simply copy the `data/` directory to back up all playlists, tracks, covers, tags, shares, and settings.

## License

Released under the [MIT License](LICENSE.md).
