(function () {
  const state = {
    siteTitle: 'VolDApp',
    theme: 'midnight',
    language: 'en',
    availableLanguages: [
      { code: 'en', label: 'English' },
      { code: 'de', label: 'Deutsch' },
    ],
    translations: {},
    stats: null,
    setupRequired: false,
    isAdmin: false,
    adminUsername: '',
    csrfToken: '',
    playlists: [],
    tags: [],
    shares: [],
    activeShare: null,
    activeShareSongs: [],
    shareLoading: false,
    directPlaylist: null,
    directPlaylistLoading: false,
    directSongEntry: null,
    directSongLoading: false,
    view: { type: 'home' },
    search: '',
    sort: 'default',
    homeSort: 'default',
    selectedTagIds: [],
    tagMode: 'AND',
    selectedSongIds: [],
    bulkTagId: '',
    merkzettel: [],
    drawerOpen: false,
    openTagPopoverSongId: null,
    editingTagId: null,
    editTagName: '',
    editTagColor: '#ff2e93',
    uploading: false,
    uploadStatus: '',
  };

  const player = {
    audio: new Audio(),
    queue: [],
    currentIndex: -1,
    isPlaying: false,
    shuffle: false,
    repeat: 'off', // off | all | one
    volume: 1,
  };
  player.audio.volume = player.volume;

  function t(key, params) {
    let text =
      state.translations && Object.prototype.hasOwnProperty.call(state.translations, key)
        ? String(state.translations[key])
        : key;
    if (params) {
      Object.keys(params).forEach((k) => {
        text = text.split('{' + k + '}').join(String(params[k]));
      });
    }
    return text;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const ICONS = {
    waveform: '<path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2"/>',
    playlists: '<path d="M21 15V6"/><path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    bookmarkCheck: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/><path d="m9 10 2 2 4-4"/>',
    bookmarkPlus: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><line x1="12" x2="12" y1="7" y2="13"/><line x1="15" x2="9" y1="10" y2="10"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    logIn: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>',
    logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    dices: '<rect width="12" height="12" x="2" y="10" rx="2" ry="2"/><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"/><path d="M6 18h.01"/><path d="M10 14h.01"/><path d="M15 6h.01"/><path d="M18 9h.01"/>',
    link: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    grip: '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
    skipBack: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
    skipForward: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    repeat1: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    hardDrive: '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    folderInput: '<path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1"/><path d="M2 13h10"/><path d="m9 16 3-3-3-3"/>',
  };

  function ic(name, size) {
    const s = size || 15;
    return `<svg class="sv-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  function fmtDur(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const s = Math.floor(sec);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function fmtDate(iso) {
    try {
      const loc = state.language === 'de' ? 'de-DE' : 'en-US';
      return new Intl.DateTimeFormat(loc, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));
    } catch (_) {
      return iso || '';
    }
  }

  function fmtBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let v = bytes;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    const formatted = i === 0 ? String(Math.round(v)) : v.toFixed(v >= 100 ? 0 : 1);
    return (state.language === 'de' ? formatted.replace('.', ',') : formatted) + ' ' + units[i];
  }

  function coverUrl(item, variant) {
    if (item && item.cover) return './cover.php?f=' + encodeURIComponent(item.cover);
    return window.SVCoverGen.generateDataUrl((item && (item.coverSeed || item.id)) || 'default', variant || 'song');
  }

  function streamUrl(song, download) {
    return (
      './stream.php?f=' +
      encodeURIComponent(song.filename) +
      (download ? '&dl=1&s=' + encodeURIComponent(song.id) : '')
    );
  }

  function downloadSongsAsZip(songsToDownload, archiveName) {
    if (!songsToDownload || !songsToDownload.length) return;
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = './zip.php';
    form.style.display = 'none';

    const idsInput = document.createElement('input');
    idsInput.type = 'hidden';
    idsInput.name = 'songIds';
    idsInput.value = JSON.stringify(songsToDownload.map((s) => s.id));
    form.appendChild(idsInput);

    const nameInput = document.createElement('input');
    nameInput.type = 'hidden';
    nameInput.name = 'name';
    nameInput.value = archiveName || 'playlist';
    form.appendChild(nameInput);

    document.body.appendChild(form);
    form.submit();
    form.remove();
    toast(t('toast.zipStarted'));
  }

  function baseUrl() {
    return window.location.origin + window.location.pathname;
  }

  function toast(msg) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function copyLink(query) {
    const url = baseUrl() + (query ? '?' + query : '');
    const fallback = function () {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        toast(t('toast.linkCopied'));
      } catch (_) {
        toast(url);
      }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => toast(t('toast.linkCopied'))).catch(fallback);
    } else {
      fallback();
    }
  }

  async function api(action, body, isForm) {
    const opts = { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: {} };
    if (body) {
      opts.headers['X-CSRF-Token'] = state.csrfToken;
      if (isForm) {
        opts.body = body;
      } else {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
    }
    const res = await fetch('./api.php?action=' + encodeURIComponent(action), opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || t('toast.requestFailed'));
    return data;
  }

  function allSongsMap() {
    const map = new Map();
    for (const pl of state.playlists) {
      for (const s of pl.songs) map.set(s.id, { song: s, playlist: pl });
    }
    return map;
  }

  function playlistsForFilenameMap() {
    const map = new Map();
    if (!state.isAdmin) return map;
    for (const pl of state.playlists) {
      const seen = new Set();
      for (const s of pl.songs || []) {
        if (!s.filename || seen.has(s.filename)) continue;
        seen.add(s.filename);
        const list = map.get(s.filename);
        if (list) list.push(pl);
        else map.set(s.filename, [pl]);
      }
    }
    return map;
  }

  function isSongDownloadable(song) {
    if (!song) return false;
    if (typeof song.allowDownloads === 'boolean') return song.allowDownloads;
    const found = allSongsMap().get(song.id);
    if (found) return found.playlist.allowDownloads !== false;
    if (state.directPlaylist && state.directPlaylist.id === song.playlistId) {
      return state.directPlaylist.allowDownloads !== false;
    }
    if (state.directSongEntry && state.directSongEntry.song && state.directSongEntry.song.id === song.id) {
      return state.directSongEntry.playlist.allowDownloads !== false;
    }
    return true;
  }

  function tagMap() {
    const map = new Map();
    for (const tag of state.tags) map.set(tag.id, tag);
    return map;
  }

  function parseRoute() {
    const p = new URLSearchParams(window.location.search);
    if (p.get('playlist')) return { type: 'playlist', playlistId: p.get('playlist') };
    if (p.get('song')) return { type: 'song', songId: p.get('song') };
    if (p.get('share')) return { type: 'share', shareId: p.get('share') };
    if (p.get('view') === 'tags') return { type: 'tags' };
    if (p.get('view') === 'settings') return { type: 'settings' };
    return { type: 'home' };
  }

  function navigate(view, push) {
    state.view = view;
    state.search = '';
    state.sort = 'default';
    state.selectedTagIds = [];
    state.selectedSongIds = [];
    state.openTagPopoverSongId = null;
    if (push !== false) {
      let q = '';
      if (view.type === 'playlist') q = '?playlist=' + encodeURIComponent(view.playlistId);
      else if (view.type === 'song') q = '?song=' + encodeURIComponent(view.songId);
      else if (view.type === 'share') q = '?share=' + encodeURIComponent(view.shareId);
      else if (view.type === 'tags') q = '?view=tags';
      else if (view.type === 'settings') q = '?view=settings';
      window.history.pushState({}, '', baseUrl() + q);
    }
    if (view.type === 'share') {
      loadPublicShare(view.shareId);
    } else if (view.type === 'playlist' && !state.playlists.some((p) => p.id === view.playlistId)) {
      loadDirectPlaylist(view.playlistId);
    } else if (view.type === 'song' && !allSongsMap().has(view.songId)) {
      loadDirectSong(view.songId);
    } else {
      render();
    }
  }

  async function loadPublicShare(shareId) {
    state.activeShare = null;
    state.activeShareSongs = [];
    state.shareLoading = true;
    render();
    try {
      const res = await fetch('./api.php?action=get_share&id=' + encodeURIComponent(shareId), {
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (res.ok && data.share) {
        state.activeShare = data.share;
        state.activeShareSongs = Array.isArray(data.songs) ? data.songs : [];
      }
    } catch (_) {}
    state.shareLoading = false;
    render();
  }

  async function loadDirectPlaylist(playlistId) {
    state.directPlaylist = null;
    state.directPlaylistLoading = true;
    render();
    try {
      const res = await fetch('./api.php?action=get_playlist&id=' + encodeURIComponent(playlistId), {
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (res.ok && data.playlist) {
        state.directPlaylist = data.playlist;
      }
    } catch (_) {}
    state.directPlaylistLoading = false;
    render();
  }

  async function loadDirectSong(songId) {
    state.directSongEntry = null;
    state.directSongLoading = true;
    render();
    try {
      const res = await fetch('./api.php?action=get_song&id=' + encodeURIComponent(songId), {
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (res.ok && data.song && data.playlist) {
        state.directSongEntry = { song: data.song, playlist: data.playlist };
      }
    } catch (_) {}
    state.directSongLoading = false;
    render();
  }

  async function loadState() {
    const data = await api('state');
    state.siteTitle = data.siteTitle || 'VolDApp';
    state.theme = ['midnight', 'abyss', 'ember'].includes(data.theme) ? data.theme : 'midnight';
    state.language = data.language || 'en';
    state.availableLanguages =
      Array.isArray(data.availableLanguages) && data.availableLanguages.length > 0
        ? data.availableLanguages
        : [
            { code: 'en', label: 'English' },
            { code: 'de', label: 'Deutsch' },
          ];
    state.translations = data.translations || {};
    state.stats = data.stats || null;
    state.setupRequired = !!data.setupRequired;
    state.isAdmin = !!data.isAdmin;
    state.adminUsername = data.adminUsername || '';
    state.csrfToken = data.csrfToken || '';
    state.playlists = data.playlists || [];
    state.tags = data.tags || [];
    state.shares = data.shares || [];

    // Prune deleted song selections & ensure bulkTagId is valid
    const validSongIds = allSongsMap();
    state.selectedSongIds = state.selectedSongIds.filter((id) => validSongIds.has(id));
    if (!state.tags.some((tg) => tg.id === state.bulkTagId)) {
      state.bulkTagId = state.tags.length > 0 ? state.tags[0].id : '';
    }

    document.documentElement.dataset.theme = state.theme;
    document.documentElement.lang = state.language;
    document.title = state.siteTitle + ' — ' + t('app.tagline');
    render();
  }

  // Player Logic
  function currentTrack() {
    return player.queue[player.currentIndex] || null;
  }

  function playQueue(songs, index) {
    if (!songs.length) return;
    player.queue = songs.slice();
    player.currentIndex = Math.max(0, Math.min(index || 0, songs.length - 1));
    loadAndPlayCurrent();
  }

  function loadAndPlayCurrent() {
    const track = currentTrack();
    if (!track) return;
    player.audio.src = streamUrl(track, false);
    player.audio
      .play()
      .then(() => {
        player.isPlaying = true;
        api('play', { songId: track.id })
          .then(() => {
            track.plays = (track.plays || 0) + 1;
          })
          .catch(() => {});
        renderPlayer();
        renderMain();
      })
      .catch(() => {
        toast(t('toast.audioError'));
      });
  }

  function togglePlayTrack(songs, song) {
    const cur = currentTrack();
    if (cur && cur.id === song.id) {
      if (player.audio.paused) {
        player.audio.play();
        player.isPlaying = true;
      } else {
        player.audio.pause();
        player.isPlaying = false;
      }
      renderPlayer();
      renderMain();
      return;
    }
    const idx = songs.findIndex((s) => s.id === song.id);
    playQueue(songs, idx >= 0 ? idx : 0);
  }

  function nextTrack() {
    if (!player.queue.length) return;
    if (player.repeat === 'one') {
      player.audio.currentTime = 0;
      player.audio.play();
      return;
    }
    if (player.shuffle && player.queue.length > 1) {
      let next = player.currentIndex;
      while (next === player.currentIndex) next = Math.floor(Math.random() * player.queue.length);
      player.currentIndex = next;
      loadAndPlayCurrent();
      return;
    }
    if (player.currentIndex + 1 < player.queue.length) {
      player.currentIndex++;
      loadAndPlayCurrent();
    } else if (player.repeat === 'all') {
      player.currentIndex = 0;
      loadAndPlayCurrent();
    } else {
      player.isPlaying = false;
      renderPlayer();
      renderMain();
    }
  }

  function prevTrack() {
    if (!player.queue.length) return;
    if (player.audio.currentTime > 3) {
      player.audio.currentTime = 0;
      return;
    }
    player.currentIndex = player.currentIndex > 0 ? player.currentIndex - 1 : player.queue.length - 1;
    loadAndPlayCurrent();
  }

  player.audio.addEventListener('ended', nextTrack);
  player.audio.addEventListener('timeupdate', () => {
    const seek = document.getElementById('sv-seek');
    const curEl = document.getElementById('sv-cur');
    const durEl = document.getElementById('sv-dur');
    if (seek && Number.isFinite(player.audio.duration) && player.audio.duration > 0) {
      seek.max = String(Math.floor(player.audio.duration));
      seek.value = String(Math.floor(player.audio.currentTime));
      if (curEl) curEl.textContent = fmtDur(player.audio.currentTime);
      if (durEl) durEl.textContent = fmtDur(player.audio.duration);
    }
  });

  function readAudioDuration(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const a = new Audio();
      a.preload = 'metadata';
      const timer = setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(0);
      }, 5000);
      a.onloadedmetadata = () => {
        clearTimeout(timer);
        const d = Number.isFinite(a.duration) ? Math.round(a.duration) : 0;
        URL.revokeObjectURL(url);
        resolve(d);
      };
      a.onerror = () => {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        resolve(0);
      };
      a.src = url;
    });
  }

  async function uploadFilesToPlaylist(playlistId, fileList) {
    const files = Array.from(fileList).filter((f) => /\.(mp3|m4a|ogg)$/i.test(f.name));
    if (!files.length) {
      toast(t('toast.invalidAudioFiles'));
      return;
    }
    state.uploading = true;
    let successCount = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      state.uploadStatus = t('playlist.uploading', { current: i + 1, total: files.length, name: f.name });
      renderMain();
      const duration = await readAudioDuration(f);
      const seed = f.name + '|' + Date.now() + '|' + i;
      const coverPng = window.SVCoverGen.generateDataUrl(seed, 'song');
      const title = f.name.replace(/\.[^.]+$/, '');
      const fd = new FormData();
      fd.append('playlistId', playlistId);
      fd.append('audio', f);
      fd.append('title', title);
      fd.append('duration', String(duration));
      fd.append('coverSeed', seed);
      fd.append('coverPng', coverPng);
      try {
        await api('upload_song', fd, true);
        successCount++;
      } catch (err) {
        toast(t('toast.uploadError', { name: f.name, error: err.message }));
      }
    }
    state.uploading = false;
    state.uploadStatus = '';
    await loadState();
    if (successCount > 0) {
      toast(t('toast.songsAppended', { count: successCount }));
    }
  }

  // Sorting helpers
  function sortPlaylistsList(list, sortMode) {
    const copy = list.slice();
    const loc = state.language || 'en';
    if (sortMode === 'newest') copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sortMode === 'oldest') copy.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortMode === 'alpha_asc') copy.sort((a, b) => a.name.localeCompare(b.name, loc));
    else if (sortMode === 'alpha_desc') copy.sort((a, b) => b.name.localeCompare(a.name, loc));
    else if (sortMode === 'songs') copy.sort((a, b) => b.songs.length - a.songs.length);
    return copy;
  }

  function sortSongsList(list, sortMode) {
    const copy = list.slice();
    const loc = state.language || 'en';
    if (sortMode === 'newest') copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sortMode === 'oldest') copy.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortMode === 'alpha_asc') copy.sort((a, b) => a.title.localeCompare(b.title, loc));
    else if (sortMode === 'alpha_desc') copy.sort((a, b) => b.title.localeCompare(a.title, loc));
    else if (sortMode === 'duration_desc') copy.sort((a, b) => (b.duration || 0) - (a.duration || 0));
    else if (sortMode === 'duration_asc') copy.sort((a, b) => (a.duration || 0) - (b.duration || 0));
    return copy;
  }

  // Rendering
  function renderTopbar() {
    const el = document.getElementById('topbar');
    el.innerHTML = `
      <div class="topbar-inner">
        <div class="brand" id="nav-brand">
          <div class="brand-mark">${ic('waveform', 17)}</div>
          <span>${esc(state.siteTitle)}</span>
        </div>
        <nav class="nav-links">
          <button class="nav-link ${state.view.type === 'home' ? 'active' : ''}" data-nav="home">${ic('playlists', 15)}<span>${esc(t('nav.playlists'))}</span></button>
          ${state.isAdmin ? `<button class="nav-link ${state.view.type === 'tags' ? 'active' : ''}" data-nav="tags">${ic('tag', 15)}<span>${esc(t('nav.tags'))}</span></button>` : ''}
          ${state.isAdmin ? `<button class="nav-link" id="nav-merkzettel">${ic('bookmark', 15)}<span>${esc(t('nav.shortlist'))}</span>${state.merkzettel.length > 0 ? `<span class="mono" style="color:var(--gold);font-size:12px;">(${state.merkzettel.length})</span>` : ''}</button>` : ''}
          ${state.isAdmin ? `<button class="nav-link ${state.view.type === 'settings' ? 'active' : ''}" data-nav="settings">${ic('settings', 15)}<span>${esc(t('nav.settings'))}</span></button>` : ''}
        </nav>
        <div class="topbar-actions">
          ${state.isAdmin
            ? `<button class="btn" id="btn-logout">${ic('logOut', 14)}<span>${esc(t('nav.logout'))}</span></button>`
            : `<button class="btn btn-primary" id="btn-auth">${ic('logIn', 14)}<span>${esc(state.setupRequired ? t('nav.adminSetup') : t('nav.adminLogin'))}</span></button>`}
        </div>
      </div>
    `;
    document.getElementById('nav-brand').onclick = () => navigate({ type: 'home' });
    el.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => navigate({ type: b.getAttribute('data-nav') });
    });
    const mz = document.getElementById('nav-merkzettel');
    if (mz) mz.onclick = () => { state.drawerOpen = true; renderDrawer(); };
    const lo = document.getElementById('btn-logout');
    if (lo) {
      lo.onclick = async () => {
        await api('logout', {});
        await loadState();
        navigate({ type: 'home' });
        toast(t('toast.logoutSuccess'));
      };
    }
    const auth = document.getElementById('btn-auth');
    if (auth) auth.onclick = () => openAuthModal();
  }

  function renderMain() {
    const root = document.getElementById('main-content');
    if (state.view.type === 'home') renderHome(root);
    else if (state.view.type === 'playlist') renderPlaylistView(root, state.view.playlistId);
    else if (state.view.type === 'song') renderSongView(root, state.view.songId);
    else if (state.view.type === 'share') renderShareView(root);
    else if (state.view.type === 'tags') renderTagsView(root);
    else if (state.view.type === 'settings') renderSettingsView(root);
  }

  function renderHome(root) {
    let list = state.playlists.slice();
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    list = sortPlaylistsList(list, state.homeSort);

    const totalSongs = state.playlists.reduce((acc, p) => acc + p.songs.length, 0);
    const canDrag = state.isAdmin && state.homeSort === 'default' && !state.search.trim();
    const canSaveSort = state.isAdmin && state.homeSort !== 'default' && state.playlists.length > 1;

    root.innerHTML = `
      <div class="section-head">
        <div>
          <h1 class="section-title">${esc(t('home.title'))}</h1>
          <div class="meta-line" style="margin-top:6px;">
            <span class="mono">${state.playlists.length}</span> ${esc(state.playlists.length === 1 ? t('home.playlistSingular') : t('home.playlistPlural'))}
            <span>·</span>
            <span class="mono">${totalSongs}</span> ${esc(totalSongs === 1 ? t('home.songSingular') : t('home.songPlural'))}
            ${canDrag && state.playlists.length > 1 ? `<span>·</span><span>${esc(t('home.dragHint'))}</span>` : ''}
          </div>
        </div>
        ${state.isAdmin ? `<button class="btn btn-primary" id="btn-new-pl">${ic('plus', 15)}<span>${esc(t('home.newPlaylist'))}</span></button>` : ''}
      </div>

      <div class="toolbar">
        <input class="input search-input" id="home-search" placeholder="${esc(t('home.searchPlaceholder'))}" value="${esc(state.search)}" />
        <select class="select" id="home-sort">
          <option value="default" ${state.homeSort === 'default' ? 'selected' : ''}>${esc(t('sort.default'))}</option>
          <option value="alpha_asc" ${state.homeSort === 'alpha_asc' ? 'selected' : ''}>${esc(t('sort.alphaAsc'))}</option>
          <option value="alpha_desc" ${state.homeSort === 'alpha_desc' ? 'selected' : ''}>${esc(t('sort.alphaDesc'))}</option>
          <option value="newest" ${state.homeSort === 'newest' ? 'selected' : ''}>${esc(t('sort.newest'))}</option>
          <option value="oldest" ${state.homeSort === 'oldest' ? 'selected' : ''}>${esc(t('sort.oldest'))}</option>
          <option value="songs" ${state.homeSort === 'songs' ? 'selected' : ''}>${esc(t('sort.songs'))}</option>
        </select>
        ${canSaveSort ? `<button class="btn btn-save-order" id="btn-save-home-sort" title="${esc(t('sort.saveOrderTitle'))}">${ic('save', 14)}<span>${esc(t('sort.saveOrder'))}</span></button>` : ''}
      </div>

      ${list.length === 0 ? `<div class="card-panel" style="text-align:center;color:var(--text-2);padding:48px 20px;">
        <div style="font-weight:700;color:#fff;margin-bottom:6px;">${esc(t('home.emptyTitle'))}</div>
        <div>${esc(state.isAdmin ? t('home.emptyAdmin') : t('home.emptyGuest'))}</div>
      </div>` : `
      <div class="playlist-grid" id="pl-grid">
        ${list.map((pl) => `
          <div class="pl-card" data-pl-id="${esc(pl.id)}" ${canDrag ? 'draggable="true"' : ''}>
            <div class="pl-stack-peek"></div>
            <div class="pl-cover-wrap">
              <img src="${esc(coverUrl(pl, 'playlist'))}" alt="${esc(pl.name)}" />
              ${pl.isPrivate ? `<div class="pl-private-badge" title="${esc(t('playlist.privateLinkOnly'))}">${ic('lock', 12)}<span>${esc(t('playlist.privateBadge'))}</span></div>` : ''}
              <div class="pl-card-actions">
                <button class="pl-card-btn" data-copy-pl="${esc(pl.id)}" title="${esc(t('home.copyLink'))}">${ic('link', 14)}</button>
                ${state.isAdmin ? `<button class="pl-card-btn" data-dup-pl="${esc(pl.id)}" title="${esc(t('playlist.duplicateTitle'))}">${ic('copy', 14)}</button>` : ''}
                ${state.isAdmin ? `<button class="pl-card-btn" data-rename-pl="${esc(pl.id)}" title="${esc(t('playlist.rename'))}">${ic('pencil', 14)}</button>` : ''}
                ${state.isAdmin ? `<button class="pl-card-btn" data-del-pl="${esc(pl.id)}" title="${esc(t('playlist.delete'))}">${ic('trash', 14)}</button>` : ''}
              </div>
            </div>
            <div class="pl-card-title">${esc(pl.name)}</div>
            <div class="pl-card-sub"><span class="mono">${pl.songs.length}</span> ${esc(pl.songs.length === 1 ? t('home.songSingular') : t('home.songPlural'))}${state.isAdmin && pl.allowDownloads === false ? ` · ${esc(t('playlist.downloadsOff'))}` : ''}</div>
          </div>
        `).join('')}
      </div>`}
    `;

    const sInp = document.getElementById('home-search');
    if (sInp) {
      sInp.oninput = (e) => {
        const pos = e.target.selectionStart;
        state.search = e.target.value;
        renderMain();
        const nextInp = document.getElementById('home-search');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      };
    }
    document.getElementById('home-sort').onchange = (e) => {
      state.homeSort = e.target.value;
      renderMain();
    };
    const btnSaveSort = document.getElementById('btn-save-home-sort');
    if (btnSaveSort) {
      btnSaveSort.onclick = async () => {
        const sortedAll = sortPlaylistsList(state.playlists, state.homeSort);
        const ids = sortedAll.map((p) => p.id);
        await api('reorder_playlists', { ids });
        state.homeSort = 'default';
        await loadState();
        toast(t('sort.savedToast'));
      };
    }
    const btnNew = document.getElementById('btn-new-pl');
    if (btnNew) btnNew.onclick = () => openNewPlaylistModal();

    root.querySelectorAll('.pl-card').forEach((card) => {
      const pid = card.getAttribute('data-pl-id');
      card.onclick = (e) => {
        if (e.target.closest('button')) return;
        navigate({ type: 'playlist', playlistId: pid });
      };
      if (canDrag) {
        card.ondragstart = (e) => {
          e.dataTransfer.setData('text/plain', pid);
          card.classList.add('dragging');
        };
        card.ondragend = () => card.classList.remove('dragging');
        card.ondragover = (e) => {
          e.preventDefault();
          card.classList.add('drag-over');
        };
        card.ondragleave = () => card.classList.remove('drag-over');
        card.ondrop = async (e) => {
          e.preventDefault();
          card.classList.remove('drag-over');
          const fromId = e.dataTransfer.getData('text/plain');
          if (!fromId || fromId === pid) return;
          const ids = state.playlists.map((p) => p.id);
          const fi = ids.indexOf(fromId);
          const ti = ids.indexOf(pid);
          if (fi < 0 || ti < 0) return;
          ids.splice(ti, 0, ids.splice(fi, 1)[0]);
          await api('reorder_playlists', { ids });
          await loadState();
        };
      }
    });

    root.querySelectorAll('[data-copy-pl]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        copyLink('playlist=' + encodeURIComponent(b.getAttribute('data-copy-pl')));
      };
    });
    root.querySelectorAll('[data-dup-pl]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const pl = state.playlists.find((p) => p.id === b.getAttribute('data-dup-pl'));
        if (pl) openDuplicatePlaylistModal(pl);
      };
    });
    root.querySelectorAll('[data-rename-pl]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const pl = state.playlists.find((p) => p.id === b.getAttribute('data-rename-pl'));
        if (pl) openRenamePlaylistModal(pl);
      };
    });
    root.querySelectorAll('[data-del-pl]').forEach((b) => {
      b.onclick = async (e) => {
        e.stopPropagation();
        const id = b.getAttribute('data-del-pl');
        const pl = state.playlists.find((p) => p.id === id);
        if (!pl) return;
        if (!confirm(t('modal.deletePlaylistMsg', { name: pl.name, count: pl.songs.length }))) return;
        await api('delete_playlist', { id });
        await loadState();
        toast(t('toast.playlistDeleted'));
      };
    });
  }

  function filterAndSortSongs(songs) {
    const tMap = tagMap();
    let list = songs.slice();
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((s) => {
        const tagNames = (s.tags || [])
          .map((id) => (tMap.get(id) ? tMap.get(id).name.toLowerCase() : ''))
          .join(' ');
        return s.title.toLowerCase().includes(q) || tagNames.includes(q);
      });
    }
    if (state.selectedTagIds.length > 0) {
      list = list.filter((s) => {
        const st = s.tags || [];
        if (state.tagMode === 'AND') return state.selectedTagIds.every((tid) => st.includes(tid));
        return state.selectedTagIds.some((tid) => st.includes(tid));
      });
    }
    return sortSongsList(list, state.sort);
  }

  function renderTrackSection(root, title, coverImg, metaText, songs, opts) {
    const tMap = tagMap();
    const filtered = filterAndSortSongs(songs);
    const cur = currentTrack();

    // Count tags present in this list
    const tagCounts = new Map();
    for (const s of songs) {
      for (const tid of s.tags || []) {
        if (tMap.has(tid)) tagCounts.set(tid, (tagCounts.get(tid) || 0) + 1);
      }
    }
    const availableTags = state.tags
      .filter((tg) => tagCounts.has(tg.id))
      .map((tg) => ({ tag: tg, count: tagCounts.get(tg.id) }));
    const canDrag =
      opts.isEditable &&
      state.isAdmin &&
      state.sort === 'default' &&
      !state.search.trim() &&
      state.selectedTagIds.length === 0;
    const canSaveSort = opts.isEditable && state.isAdmin && state.sort !== 'default' && songs.length > 1;
    const showBulk = opts.isEditable && state.isAdmin && songs.length > 0;
    const isFiltered = !!state.search.trim() || state.selectedTagIds.length > 0;
    const downloadableVisible = filtered.filter((s) =>
      opts.isSongDownloadable ? opts.isSongDownloadable(s) : opts.allowDownloads !== false
    );

    // Valid selected songs within this playlist
    const songIdSet = new Set(songs.map((s) => s.id));
    const activeSelectedIds = state.selectedSongIds.filter((id) => songIdSet.has(id));
    const filteredIds = filtered.map((s) => s.id);
    const allFilteredSelected =
      filteredIds.length > 0 && filteredIds.every((id) => activeSelectedIds.includes(id));

    root.innerHTML = `
      <div style="margin-bottom:16px;">
        <button class="btn" id="btn-back-home">${ic('arrowLeft', 15)}<span>${esc(t('playlist.backAll'))}</span></button>
      </div>
      <div class="detail-hero">
        <div class="detail-cover"><img src="${esc(coverImg)}" alt="${esc(title)}" /></div>
        <div class="detail-info">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:8px;">
            <h1 style="margin-bottom:0;">${esc(title)}</h1>
            ${opts.isPrivate ? `<span class="detail-private-badge" title="${esc(t('playlist.privateLinkOnly'))}">${ic('lock', 13)}<span>${esc(t('playlist.privateBadge'))}</span></span>` : ''}
          </div>
          <div class="meta-line">${metaText}</div>
          <div class="detail-actions">
            <button class="btn btn-primary" id="btn-play-all">${ic('play', 14)}<span>${esc(t('playlist.play'))}</span></button>
            <button class="btn" id="btn-shuffle-all">${ic('shuffle', 15)}<span>${esc(t('playlist.shuffle'))}</span></button>
            <button class="btn" id="btn-copy-this">${ic('link', 15)}<span>${esc(t('playlist.copyLink'))}</span></button>
            ${downloadableVisible.length > 0 ? `<button class="btn ${isFiltered ? 'btn-private-active' : ''}" id="btn-download-zip" title="${esc(isFiltered ? t('playlist.downloadZipFilteredTitle') : t('playlist.downloadZipAllTitle'))}">${ic('download', 15)}<span>${esc(isFiltered ? t('playlist.downloadZipFiltered', { count: downloadableVisible.length }) : t('playlist.downloadZipAll', { count: downloadableVisible.length }))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn ${opts.isPrivate ? 'btn-private-active' : ''}" id="btn-pl-private" title="${esc(opts.isPrivate ? t('playlist.makePublicTitle') : t('playlist.makePrivateTitle'))}">${opts.isPrivate ? ic('lock', 14) : ic('globe', 14)}<span>${esc(opts.isPrivate ? t('playlist.privateLinkOnly') : t('playlist.publicLabel'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn ${opts.allowDownloads === false ? 'btn-dl-off' : ''}" id="btn-pl-dl" title="${esc(t('playlist.downloadsToggleTitle'))}">${ic('download', 14)}<span>${esc(opts.allowDownloads === false ? t('playlist.downloadsOff') : t('playlist.downloadsOn'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin && songs.length > 1 ? `<button class="btn" id="btn-pl-random" title="${esc(t('playlist.randomizeTitle'))}">${ic('dices', 15)}<span>${esc(t('playlist.randomize'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn" id="btn-pl-dup" title="${esc(t('playlist.duplicateTitle'))}">${ic('copy', 14)}<span>${esc(t('playlist.duplicate'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn" id="btn-pl-rename">${ic('pencil', 14)}<span>${esc(t('playlist.rename'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn" id="btn-pl-regen">${ic('refresh', 14)}<span>${esc(t('playlist.newCover'))}</span></button>` : ''}
            ${opts.isEditable && state.isAdmin ? `<button class="btn btn-danger" id="btn-pl-del">${ic('trash', 14)}<span>${esc(t('playlist.delete'))}</span></button>` : ''}
          </div>
        </div>
      </div>

      ${opts.isEditable && state.isAdmin ? `
        <div class="upload-zone" id="upload-zone">
          <input type="file" id="upload-input" accept=".mp3,.m4a,.ogg,audio/*" multiple class="hidden" />
          <div style="display:inline-flex;align-items:center;gap:8px;font-weight:600;margin-bottom:4px;"><span style="color:var(--gold);display:inline-flex;">${ic('upload', 16)}</span><span>${state.uploading ? esc(state.uploadStatus) : esc(t('playlist.uploadPrompt'))}</span></div>
          <div style="font-size:12px;color:var(--text-2);">${esc(t('playlist.uploadHint'))}</div>
        </div>
      ` : ''}

      <div class="toolbar">
        <input class="input search-input" id="pl-search" placeholder="${esc(t('playlist.searchPlaceholder'))}" value="${esc(state.search)}" />
        <select class="select" id="pl-sort">
          <option value="default" ${state.sort === 'default' ? 'selected' : ''}>${esc(t('sort.default'))}</option>
          <option value="alpha_asc" ${state.sort === 'alpha_asc' ? 'selected' : ''}>${esc(t('sort.titleAsc'))}</option>
          <option value="alpha_desc" ${state.sort === 'alpha_desc' ? 'selected' : ''}>${esc(t('sort.titleDesc'))}</option>
          <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>${esc(t('sort.newest'))}</option>
          <option value="oldest" ${state.sort === 'oldest' ? 'selected' : ''}>${esc(t('sort.oldest'))}</option>
          <option value="duration_desc" ${state.sort === 'duration_desc' ? 'selected' : ''}>${esc(t('sort.durationDesc'))}</option>
          <option value="duration_asc" ${state.sort === 'duration_asc' ? 'selected' : ''}>${esc(t('sort.durationAsc'))}</option>
        </select>
        ${canSaveSort ? `<button class="btn btn-save-order" id="btn-save-pl-sort" title="${esc(t('sort.saveOrderTitle'))}">${ic('save', 14)}<span>${esc(t('sort.saveOrder'))}</span></button>` : ''}
      </div>

      ${availableTags.length > 0 ? `
        <div class="tag-filter-bar">
          <div class="segmented">
            <button id="mode-and" class="${state.tagMode === 'AND' ? 'active' : ''}">${esc(t('playlist.filterAnd'))}</button>
            <button id="mode-or" class="${state.tagMode === 'OR' ? 'active' : ''}">${esc(t('playlist.filterOr'))}</button>
          </div>
          ${availableTags.map(({ tag, count }) => `
            <button class="tag-btn ${state.selectedTagIds.includes(tag.id) ? 'active' : ''}" data-filter-tag="${esc(tag.id)}">
              <span class="tag-swatch" style="background:${esc(tag.color)}"></span>
              <span>${esc(tag.name)}</span>
              <span class="mono" style="opacity:.7">${count}</span>
            </button>
          `).join('')}
          ${state.selectedTagIds.length > 0 ? `<button class="btn" id="btn-clear-tags" style="padding:5px 10px;font-size:12px;">${ic('x', 13)}<span>${esc(t('playlist.clearFilters'))}</span></button>` : ''}
        </div>
      ` : ''}

      ${showBulk ? `
        <div class="bulk-bar ${activeSelectedIds.length > 0 ? 'active' : ''}">
          <div class="bulk-left">
            <label class="sv-check-label">
              <input type="checkbox" class="sv-check" id="bulk-select-all" ${allFilteredSelected ? 'checked' : ''} />
              <span>${esc(t('bulk.selectAll'))}</span>
            </label>
            ${activeSelectedIds.length > 0 ? `<span class="mono" style="font-size:12px;color:var(--gold);font-weight:700;">${esc(t('bulk.selectedCount', { count: activeSelectedIds.length }))}</span>` : ''}
          </div>
          ${activeSelectedIds.length > 0 ? `
            <div class="bulk-right">
              ${state.tags.length > 0 ? `
                <select class="select" id="bulk-tag-select" style="padding:7px 12px;font-size:13px;">
                  ${state.tags.map((tg) => `<option value="${esc(tg.id)}" ${state.bulkTagId === tg.id ? 'selected' : ''}>${esc(tg.name)}</option>`).join('')}
                </select>
                <button class="btn btn-primary" id="btn-bulk-add" style="padding:7px 12px;">${ic('plus', 14)}<span>${esc(t('bulk.addTag'))}</span></button>
                <button class="btn" id="btn-bulk-rm" style="padding:7px 12px;">${ic('minus', 14)}<span>${esc(t('bulk.removeTag'))}</span></button>
              ` : `<span style="font-size:12px;color:var(--text-2);">${esc(t('playlist.noTagsYet'))}</span>`}
              <button class="btn" id="btn-bulk-transfer" style="padding:7px 12px;">${ic('folderInput', 14)}<span>${esc(t('bulk.transfer'))}</span></button>
              <button class="btn" id="btn-bulk-clear" style="padding:7px 10px;">${ic('x', 13)}<span>${esc(t('bulk.clear'))}</span></button>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${filtered.length === 0 ? `<div class="card-panel" style="text-align:center;color:var(--text-2);padding:40px 20px;">${esc(songs.length === 0 ? t('playlist.empty') : t('playlist.noMatches'))}</div>` : `
        <div class="track-list" id="track-list">
          ${(() => {
            const plByFile = playlistsForFilenameMap();
            return filtered.map((s) => {
            const isPlaying = cur && cur.id === s.id && player.isPlaying;
            const isCur = cur && cur.id === s.id;
            const inMz = state.merkzettel.includes(s.id);
            const isSel = activeSelectedIds.includes(s.id);
            const songTagSet = new Set(s.tags || []);
            const tagNames = state.tags.filter((tg) => songTagSet.has(tg.id));
            const matchingPls = state.isAdmin ? plByFile.get(s.filename) || [] : [];
            const linkedPls = opts.playlistId
              ? matchingPls.filter((p) => p.id !== opts.playlistId)
              : matchingPls;
            const popOpen = state.openTagPopoverSongId === s.id;
            return `
              <div class="track-row ${showBulk ? 'has-check' : ''} ${isCur ? 'playing' : ''} ${isSel ? 'selected' : ''}" data-song-id="${esc(s.id)}" ${canDrag ? 'draggable="true"' : ''}>
                <div>${canDrag ? `<span class="drag-handle" title="${esc(t('home.dragToSort'))}">${ic('grip', 15)}</span>` : ''}</div>
                ${showBulk ? `<div><input type="checkbox" class="sv-check" data-sel-song="${esc(s.id)}" aria-label="${esc(t('bulk.selectSongCheckbox'))}" ${isSel ? 'checked' : ''} /></div>` : ''}
                <div class="track-thumb" data-play-song="${esc(s.id)}">
                  <img src="${esc(coverUrl(s, 'song'))}" alt="${esc(s.title)}" />
                  <div class="track-thumb-play">${isPlaying ? ic('pause', 16) : ic('play', 16)}</div>
                </div>
                <div style="min-width:0;">
                  <div class="track-title" data-open-song="${esc(s.id)}">${esc(s.title)}</div>
                  <div class="track-sub">
                    <span class="mono">▶ ${s.plays || 0}</span>
                    ${tagNames.length ? ' · ' + tagNames.map((tg) => `<span style="color:${esc(tg.color)}">${esc(tg.name)}</span>`).join(' · ') : ''}
                    ${state.isAdmin && linkedPls.length > 0 ? `<span class="song-pl-inline"> · <span style="color:var(--gold);display:inline-flex;">${ic('playlists', 12)}</span> <span>${esc(opts.playlistId ? t('song.alsoIn') : t('song.inPlaylists'))}</span> ${linkedPls.map((p) => `<button type="button" class="song-pl-link" data-jump-pl="${esc(p.id)}">${p.isPrivate ? ic('lock', 10) : ''}<span>${esc(p.name)}</span></button>`).join(', ')}</span>` : ''}
                  </div>
                </div>
                <div class="track-meta mono">${fmtDur(s.duration)}</div>
                <div class="track-meta">${fmtDate(s.createdAt)}</div>
                <div class="track-actions">
                  ${state.isAdmin ? `<button class="icon-act ${popOpen ? 'active' : ''}" data-tag-pop="${esc(s.id)}" title="${esc(t('playlist.assignTags'))}">${ic('tag', 15)}</button>` : ''}
                  ${state.isAdmin ? `<button class="icon-act ${inMz ? 'active' : ''}" data-mz-toggle="${esc(s.id)}" title="${esc(inMz ? t('playlist.removeFromShortlist') : t('playlist.addToShortlist'))}">${inMz ? ic('bookmarkCheck', 15) : ic('bookmarkPlus', 15)}</button>` : ''}
                  ${(opts.isSongDownloadable ? opts.isSongDownloadable(s) : opts.allowDownloads !== false) ? `<a class="icon-act" href="${esc(streamUrl(s, true))}" download title="${esc(t('playlist.downloadSong'))}">${ic('download', 15)}</a>` : ''}
                  <button class="icon-act" data-copy-song="${esc(s.id)}" title="${esc(t('playlist.copySongLink'))}">${ic('link', 15)}</button>
                  ${opts.isEditable && state.isAdmin ? `<button class="icon-act" data-transfer-song="${esc(s.id)}" title="${esc(t('song.transferTitle'))}">${ic('folderInput', 14)}</button>` : ''}
                  ${opts.isEditable && state.isAdmin ? `<button class="icon-act" data-rename-song="${esc(s.id)}" title="${esc(t('playlist.renameSong'))}">${ic('pencil', 14)}</button>` : ''}
                  ${opts.isEditable && state.isAdmin ? `<button class="icon-act" data-del-song="${esc(s.id)}" title="${esc(t('playlist.deleteSong'))}">${ic('trash', 14)}</button>` : ''}
                </div>
                ${popOpen ? `
                  <div class="tag-popover" data-popover-box="1">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;">
                      <span>${esc(t('playlist.assignTags'))}</span>
                      <button class="icon-act" data-close-pop="1" style="width:24px;height:24px;">${ic('x', 14)}</button>
                    </div>
                    <div class="tag-popover-list">
                      ${state.tags.length === 0 ? `<div style="font-size:12px;color:var(--text-2);">${esc(t('playlist.noTagsYet'))}</div>` :
                        state.tags.map((tg) => {
                          const has = (s.tags || []).includes(tg.id);
                          return `<button class="tag-pop-item ${has ? 'assigned' : ''}" data-toggle-song-tag="${esc(s.id)}" data-tid="${esc(tg.id)}">
                            <span style="display:flex;align-items:center;gap:8px;"><span class="tag-swatch" style="background:${esc(tg.color)}"></span>${esc(tg.name)}</span>
                            <span style="color:var(--gold);display:inline-flex;">${has ? ic('check', 14) : ''}</span>
                          </button>`;
                        }).join('')
                      }
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('');
          })()}
        </div>
      `}
    `;

    const btnBackHome = document.getElementById('btn-back-home');
    if (btnBackHome) btnBackHome.onclick = () => navigate({ type: 'home' });
    const btnPlayAll = document.getElementById('btn-play-all');
    if (btnPlayAll) btnPlayAll.onclick = () => { player.shuffle = false; playQueue(filtered, 0); };
    const btnShuffleAll = document.getElementById('btn-shuffle-all');
    if (btnShuffleAll) {
      btnShuffleAll.onclick = () => {
        if (!filtered.length) return;
        player.shuffle = true;
        playQueue(filtered, Math.floor(Math.random() * filtered.length));
      };
    }
    const btnCopyThis = document.getElementById('btn-copy-this');
    if (btnCopyThis) btnCopyThis.onclick = () => copyLink(opts.shareQuery);
    const btnDownloadZip = document.getElementById('btn-download-zip');
    if (btnDownloadZip) {
      btnDownloadZip.onclick = () =>
        downloadSongsAsZip(
          downloadableVisible,
          isFiltered ? title + ' (' + t('playlist.filteredZipSuffix') + ')' : title
        );
    }

    const btnPlPrivate = document.getElementById('btn-pl-private');
    if (btnPlPrivate && opts.onTogglePrivate) btnPlPrivate.onclick = opts.onTogglePrivate;
    const btnPlDl = document.getElementById('btn-pl-dl');
    if (btnPlDl && opts.onToggleDownloads) btnPlDl.onclick = opts.onToggleDownloads;
    const btnPlRandom = document.getElementById('btn-pl-random');
    if (btnPlRandom && opts.onRandomize) btnPlRandom.onclick = opts.onRandomize;
    const btnPlDup = document.getElementById('btn-pl-dup');
    if (btnPlDup && opts.onDuplicate) btnPlDup.onclick = opts.onDuplicate;
    const btnPlRename = document.getElementById('btn-pl-rename');
    if (btnPlRename && opts.onRename) btnPlRename.onclick = opts.onRename;
    const btnPlRegen = document.getElementById('btn-pl-regen');
    if (btnPlRegen && opts.onRegenCover) btnPlRegen.onclick = opts.onRegenCover;
    const btnPlDel = document.getElementById('btn-pl-del');
    if (btnPlDel && opts.onDelete) btnPlDel.onclick = opts.onDelete;

    const uz = document.getElementById('upload-zone');
    const ui = document.getElementById('upload-input');
    if (uz && ui && opts.playlistId) {
      uz.onclick = () => ui.click();
      ui.onchange = (e) => {
        if (e.target.files.length) uploadFilesToPlaylist(opts.playlistId, e.target.files);
      };
      uz.ondragover = (e) => {
        e.preventDefault();
        uz.classList.add('dragover');
      };
      uz.ondragleave = () => uz.classList.remove('dragover');
      uz.ondrop = (e) => {
        e.preventDefault();
        uz.classList.remove('dragover');
        if (e.dataTransfer.files.length) uploadFilesToPlaylist(opts.playlistId, e.dataTransfer.files);
      };
    }

    const plSearch = document.getElementById('pl-search');
    if (plSearch) {
      plSearch.oninput = (e) => {
        const pos = e.target.selectionStart;
        state.search = e.target.value;
        renderMain();
        const nextInp = document.getElementById('pl-search');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      };
    }
    document.getElementById('pl-sort').onchange = (e) => {
      state.sort = e.target.value;
      renderMain();
    };
    const btnSavePlSort = document.getElementById('btn-save-pl-sort');
    if (btnSavePlSort && opts.playlistId) {
      btnSavePlSort.onclick = async () => {
        const sortedAll = sortSongsList(songs, state.sort);
        const ids = sortedAll.map((s) => s.id);
        await api('reorder_songs', { playlistId: opts.playlistId, ids });
        state.sort = 'default';
        await loadState();
        toast(t('sort.savedToast'));
      };
    }

    const mAnd = document.getElementById('mode-and');
    const mOr = document.getElementById('mode-or');
    if (mAnd) mAnd.onclick = () => { state.tagMode = 'AND'; renderMain(); };
    if (mOr) mOr.onclick = () => { state.tagMode = 'OR'; renderMain(); };
    const clr = document.getElementById('btn-clear-tags');
    if (clr) clr.onclick = () => { state.selectedTagIds = []; renderMain(); };

    root.querySelectorAll('[data-filter-tag]').forEach((b) => {
      b.onclick = () => {
        const tid = b.getAttribute('data-filter-tag');
        if (state.selectedTagIds.includes(tid)) state.selectedTagIds = state.selectedTagIds.filter((x) => x !== tid);
        else state.selectedTagIds.push(tid);
        renderMain();
      };
    });

    // Bulk selection & bulk tagging handlers
    const bulkAll = document.getElementById('bulk-select-all');
    if (bulkAll) {
      bulkAll.onchange = () => {
        if (allFilteredSelected) {
          state.selectedSongIds = state.selectedSongIds.filter((id) => !filteredIds.includes(id));
        } else {
          const next = new Set(state.selectedSongIds);
          filteredIds.forEach((id) => next.add(id));
          state.selectedSongIds = Array.from(next);
        }
        renderMain();
      };
    }
    const bulkSelect = document.getElementById('bulk-tag-select');
    if (bulkSelect) {
      bulkSelect.onchange = (e) => {
        state.bulkTagId = e.target.value;
      };
    }
    const runBulkTag = async (mode) => {
      const tagId = bulkSelect ? bulkSelect.value : state.bulkTagId;
      if (!tagId || !activeSelectedIds.length) return;
      state.bulkTagId = tagId;
      try {
        await api('bulk_song_tags', {
          songIds: activeSelectedIds,
          tagIds: [tagId],
          mode,
        });
        await loadState();
        const tagObj = tagMap().get(tagId);
        toast(
          t(mode === 'add' ? 'bulk.addedToast' : 'bulk.removedToast', {
            tag: tagObj ? tagObj.name : '',
            count: activeSelectedIds.length,
          })
        );
      } catch (err) {
        toast(err.message);
      }
    };
    const btnBulkAdd = document.getElementById('btn-bulk-add');
    if (btnBulkAdd) btnBulkAdd.onclick = () => runBulkTag('add');
    const btnBulkRm = document.getElementById('btn-bulk-rm');
    if (btnBulkRm) btnBulkRm.onclick = () => runBulkTag('remove');
    const btnBulkTransfer = document.getElementById('btn-bulk-transfer');
    if (btnBulkTransfer) {
      btnBulkTransfer.onclick = () => {
        if (!activeSelectedIds.length) return;
        const singleSong =
          activeSelectedIds.length === 1
            ? songs.find((s) => s.id === activeSelectedIds[0])
            : null;
        openTransferSongsModal(
          activeSelectedIds.slice(),
          opts.playlistId,
          singleSong ? singleSong.title : null
        );
      };
    }
    const btnBulkClear = document.getElementById('btn-bulk-clear');
    if (btnBulkClear) {
      btnBulkClear.onclick = () => {
        state.selectedSongIds = [];
        renderMain();
      };
    }
    root.querySelectorAll('[data-sel-song]').forEach((cb) => {
      cb.onchange = (e) => {
        const sid = cb.getAttribute('data-sel-song');
        if (e.target.checked) {
          if (!state.selectedSongIds.includes(sid)) state.selectedSongIds.push(sid);
        } else {
          state.selectedSongIds = state.selectedSongIds.filter((x) => x !== sid);
        }
        renderMain();
      };
    });

    root.querySelectorAll('[data-play-song]').forEach((el) => {
      el.onclick = () => {
        const song = filtered.find((s) => s.id === el.getAttribute('data-play-song'));
        if (song) togglePlayTrack(filtered, song);
      };
    });
    root.querySelectorAll('[data-open-song]').forEach((el) => {
      el.onclick = () => navigate({ type: 'song', songId: el.getAttribute('data-open-song') });
    });
    root.querySelectorAll('[data-jump-pl]').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        navigate({ type: 'playlist', playlistId: el.getAttribute('data-jump-pl') });
      };
    });
    root.querySelectorAll('[data-copy-song]').forEach((el) => {
      el.onclick = () => copyLink('song=' + encodeURIComponent(el.getAttribute('data-copy-song')));
    });
    root.querySelectorAll('[data-mz-toggle]').forEach((el) => {
      el.onclick = () => {
        const sid = el.getAttribute('data-mz-toggle');
        if (state.merkzettel.includes(sid)) {
          state.merkzettel = state.merkzettel.filter((x) => x !== sid);
          toast(t('toast.shortlistRemoved'));
        } else {
          state.merkzettel.push(sid);
          toast(t('toast.shortlistAdded'));
        }
        renderTopbar();
        renderMain();
      };
    });
    root.querySelectorAll('[data-tag-pop]').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const sid = el.getAttribute('data-tag-pop');
        state.openTagPopoverSongId = state.openTagPopoverSongId === sid ? null : sid;
        renderMain();
      };
    });
    root.querySelectorAll('[data-close-pop]').forEach((el) => {
      el.onclick = () => { state.openTagPopoverSongId = null; renderMain(); };
    });
    root.querySelectorAll('[data-toggle-song-tag]').forEach((el) => {
      el.onclick = async () => {
        const sid = el.getAttribute('data-toggle-song-tag');
        const tid = el.getAttribute('data-tid');
        const info = allSongsMap().get(sid);
        if (!info) return;
        const nextTags = (info.song.tags || []).includes(tid)
          ? info.song.tags.filter((x) => x !== tid)
          : [...(info.song.tags || []), tid];
        await api('update_song', { id: sid, tags: nextTags });
        info.song.tags = nextTags;
        renderMain();
      };
    });
    root.querySelectorAll('[data-transfer-song]').forEach((el) => {
      el.onclick = () => {
        const sid = el.getAttribute('data-transfer-song');
        const info = allSongsMap().get(sid);
        if (!info) return;
        openTransferSongsModal([sid], opts.playlistId || info.playlist.id, info.song.title);
      };
    });
    root.querySelectorAll('[data-rename-song]').forEach((el) => {
      el.onclick = async () => {
        const sid = el.getAttribute('data-rename-song');
        const info = allSongsMap().get(sid);
        if (!info) return;
        const name = prompt(t('modal.newSongTitleLabel') + ':', info.song.title);
        if (name && name.trim()) {
          await api('update_song', { id: sid, title: name.trim() });
          await loadState();
          toast(t('toast.songRenamed'));
        }
      };
    });
    root.querySelectorAll('[data-del-song]').forEach((el) => {
      el.onclick = async () => {
        const sid = el.getAttribute('data-del-song');
        const info = allSongsMap().get(sid);
        if (!info) return;
        if (!confirm(t('modal.deleteSongMsg', { title: info.song.title }))) return;
        await api('delete_song', { id: sid });
        await loadState();
        toast(t('toast.songDeleted'));
      };
    });

    if (canDrag && opts.playlistId) {
      root.querySelectorAll('.track-row').forEach((row) => {
        const sid = row.getAttribute('data-song-id');
        row.ondragstart = (e) => {
          e.dataTransfer.setData('text/plain', sid);
        };
        row.ondragover = (e) => {
          e.preventDefault();
          row.classList.add('drag-over');
        };
        row.ondragleave = () => row.classList.remove('drag-over');
        row.ondrop = async (e) => {
          e.preventDefault();
          row.classList.remove('drag-over');
          const fromId = e.dataTransfer.getData('text/plain');
          if (!fromId || fromId === sid) return;
          const ids = songs.map((s) => s.id);
          const fi = ids.indexOf(fromId);
          const ti = ids.indexOf(sid);
          if (fi < 0 || ti < 0) return;
          ids.splice(ti, 0, ids.splice(fi, 1)[0]);
          await api('reorder_songs', { playlistId: opts.playlistId, ids });
          await loadState();
        };
      });
    }
  }

  function renderPlaylistView(root, playlistId) {
    const pl =
      state.playlists.find((p) => p.id === playlistId) ||
      (state.directPlaylist && state.directPlaylist.id === playlistId ? state.directPlaylist : null);
    if (!pl) {
      if (state.directPlaylistLoading) {
        root.innerHTML = `<div class="loading-box">${esc(t('playlist.loading'))}</div>`;
        return;
      }
      root.innerHTML = `<div class="card-panel">${esc(t('playlist.notFound'))} <button class="btn" id="go-home">${esc(t('playlist.toOverview'))}</button></div>`;
      document.getElementById('go-home').onclick = () => navigate({ type: 'home' });
      return;
    }
    const totalSec = pl.songs.reduce((a, s) => a + (s.duration || 0), 0);
    renderTrackSection(
      root,
      pl.name,
      coverUrl(pl, 'playlist'),
      `<span class="mono">${pl.songs.length}</span> ${esc(pl.songs.length === 1 ? t('home.songSingular') : t('home.songPlural'))} <span>·</span> <span class="mono">${fmtDur(totalSec)}</span> ${esc(t('playlist.totalDuration'))}`,
      pl.songs,
      {
        isEditable: true,
        isPrivate: !!pl.isPrivate,
        allowDownloads: pl.allowDownloads !== false,
        playlistId: pl.id,
        shareQuery: 'playlist=' + encodeURIComponent(pl.id),
        onTogglePrivate: async () => {
          const nextPrivate = !pl.isPrivate;
          await api('update_playlist', { id: pl.id, isPrivate: nextPrivate });
          await loadState();
          toast(nextPrivate ? t('toast.playlistPrivate') : t('toast.playlistPublic'));
        },
        onToggleDownloads: async () => {
          const nextAllow = pl.allowDownloads === false;
          await api('update_playlist', { id: pl.id, allowDownloads: nextAllow });
          await loadState();
          toast(nextAllow ? t('toast.playlistDownloadsEnabled') : t('toast.playlistDownloadsDisabled'));
        },
        onRandomize: async () => {
          if (pl.songs.length < 2) return;
          const ids = pl.songs.map((s) => s.id);
          for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = ids[i];
            ids[i] = ids[j];
            ids[j] = tmp;
          }
          if (ids.every((id, idx) => id === pl.songs[idx].id)) {
            ids.push(ids.shift());
          }
          state.sort = 'default';
          await api('reorder_songs', { playlistId: pl.id, ids });
          await loadState();
          toast(t('toast.randomized'));
        },
        onDuplicate: () => openDuplicatePlaylistModal(pl),
        onRename: () => openRenamePlaylistModal(pl),
        onRegenCover: async () => {
          const seed = pl.id + '|' + pl.name + '|' + Date.now();
          const png = window.SVCoverGen.generateDataUrl(seed, 'playlist');
          await api('update_playlist', { id: pl.id, coverSeed: seed, coverPng: png });
          await loadState();
          toast(t('toast.coverUpdated'));
        },
        onDelete: async () => {
          if (!confirm(t('modal.deletePlaylistMsg', { name: pl.name, count: pl.songs.length }))) return;
          await api('delete_playlist', { id: pl.id });
          await loadState();
          navigate({ type: 'home' });
          toast(t('toast.playlistDeleted'));
        },
      }
    );
  }

  function renderShareView(root) {
    if (state.shareLoading) {
      root.innerHTML = `<div class="loading-box">${esc(t('share.loading'))}</div>`;
      return;
    }
    if (!state.activeShare) {
      root.innerHTML = `<div class="card-panel">${esc(t('share.notFound'))} <button class="btn" id="go-home">${esc(t('share.viewAll'))}</button></div>`;
      const btn = document.getElementById('go-home');
      if (btn) btn.onclick = () => navigate({ type: 'home' });
      return;
    }
    const sMap = allSongsMap();
    const songs =
      state.activeShareSongs.length > 0
        ? state.activeShareSongs
        : state.activeShare.songIds.map((id) => sMap.get(id)).filter(Boolean).map((x) => x.song);
    const cover = window.SVCoverGen.generateDataUrl('share:' + state.activeShare.id + ':' + state.activeShare.title, 'playlist');
    const totalSec = songs.reduce((a, s) => a + (s.duration || 0), 0);
    renderTrackSection(
      root,
      state.activeShare.title,
      cover,
      `${esc(t('share.subtitle'))} <span>·</span> <span class="mono">${songs.length}</span> ${esc(songs.length === 1 ? t('home.songSingular') : t('home.songPlural'))} <span>·</span> <span class="mono">${fmtDur(totalSec)}</span>`,
      songs,
      {
        isEditable: false,
        allowDownloads: true,
        isSongDownloadable: (s) => isSongDownloadable(s),
        shareQuery: 'share=' + encodeURIComponent(state.activeShare.id),
      }
    );
  }

  function renderSongView(root, songId) {
    const entry =
      allSongsMap().get(songId) ||
      (state.directSongEntry && state.directSongEntry.song && state.directSongEntry.song.id === songId
        ? state.directSongEntry
        : null);
    if (!entry) {
      if (state.directSongLoading) {
        root.innerHTML = `<div class="loading-box">${esc(t('song.loading'))}</div>`;
        return;
      }
      root.innerHTML = `<div class="card-panel">${esc(t('song.notFound'))} <button class="btn" id="go-home">${esc(t('playlist.toOverview'))}</button></div>`;
      document.getElementById('go-home').onclick = () => navigate({ type: 'home' });
      return;
    }
    const { song, playlist } = entry;
    const canDownload = playlist.allowDownloads !== false;
    const canAccessPlaylist = !!playlist.id && (state.isAdmin || !playlist.isPrivate);
    const tMap = tagMap();
    const cur = currentTrack();
    const isPlaying = cur && cur.id === song.id && player.isPlaying;
    const songTagSet = new Set(song.tags || []);
    const tagObjs = state.tags.filter((tg) => songTagSet.has(tg.id));
    const inMz = state.merkzettel.includes(song.id);
    const containingPlaylists = state.isAdmin
      ? state.playlists.filter((p) => (p.songs || []).some((s) => s.filename === song.filename))
      : [];

    root.innerHTML = `
      <div style="margin-bottom:18px;">
        ${canAccessPlaylist
          ? `<button class="btn" id="btn-back-pl">${ic('arrowLeft', 15)}<span>${esc(t('song.backTo', { playlist: playlist.name }))}</span></button>`
          : `<button class="btn" id="btn-back-home-song">${ic('arrowLeft', 15)}<span>${esc(t('playlist.backAll'))}</span></button>`}
      </div>
      <div class="detail-hero" style="border-bottom:none;padding-bottom:0;align-items:flex-start;">
        <div class="detail-cover" style="width:270px;height:270px;"><img src="${esc(coverUrl(song, 'song'))}" alt="${esc(song.title)}" /></div>
        <div class="detail-info">
          <div style="font-size:12px;font-weight:700;color:var(--gold);margin-bottom:6px;">${esc(t('song.label'))}</div>
          <h1>${esc(song.title)}</h1>
          <div class="meta-line" style="margin-bottom:8px;">
            ${canAccessPlaylist ? `<span>${esc(t('song.playlistPrefix'))} <strong>${esc(playlist.name)}</strong></span><span>·</span>` : ''}
            <span class="mono">${fmtDur(song.duration)}</span>
            <span>·</span>
            <span>${fmtDate(song.createdAt)}</span>
            <span>·</span>
            <span class="mono">▶ ${song.plays || 0}</span>
          </div>
          ${tagObjs.length ? `<div class="meta-line">${tagObjs.map((tg) => `<span style="color:${esc(tg.color)};font-weight:600">${esc(tg.name)}</span>`).join('<span>·</span>')}</div>` : ''}
          ${state.isAdmin && containingPlaylists.length > 0 ? `
            <div class="song-pl-list">
              <span class="song-pl-label">${ic('playlists', 14)}<span>${esc(t('song.inPlaylists'))}</span></span>
              ${containingPlaylists.map((p) => `<button type="button" class="song-pl-chip ${p.id === playlist.id ? 'current' : ''}" data-song-jump-pl="${esc(p.id)}">${p.isPrivate ? ic('lock', 12) : ''}<span>${esc(p.name)}</span></button>`).join('')}
            </div>
          ` : ''}
          <div class="detail-actions">
            <button class="btn btn-primary" id="btn-song-play">${isPlaying ? ic('pause', 14) + '<span>' + esc(t('playlist.pause')) + '</span>' : ic('play', 14) + '<span>' + esc(t('playlist.play')) + '</span>'}</button>
            ${canDownload ? `<a class="btn" href="${esc(streamUrl(song, true))}" download>${ic('download', 15)}<span>${esc(t('song.download'))}</span></a>` : ''}
            <button class="btn" id="btn-song-copy">${ic('link', 15)}<span>${esc(t('playlist.copyLink'))}</span></button>
            ${state.isAdmin ? `<button class="btn" id="btn-song-mz">${inMz ? ic('bookmarkCheck', 15) + '<span>' + esc(t('song.onShortlist')) + '</span>' : ic('bookmarkPlus', 15) + '<span>' + esc(t('song.shortlist')) + '</span>'}</button>` : ''}
            ${state.isAdmin ? `<button class="btn" id="btn-song-transfer" title="${esc(t('song.transferTitle'))}">${ic('folderInput', 14)}<span>${esc(t('song.transfer'))}</span></button>` : ''}
            ${state.isAdmin ? `<button class="btn" id="btn-song-regen">${ic('refresh', 14)}<span>${esc(t('playlist.newCover'))}</span></button>` : ''}
          </div>
        </div>
      </div>
    `;

    const backPlBtn = document.getElementById('btn-back-pl');
    if (backPlBtn) backPlBtn.onclick = () => navigate({ type: 'playlist', playlistId: playlist.id });
    const backHomeSongBtn = document.getElementById('btn-back-home-song');
    if (backHomeSongBtn) backHomeSongBtn.onclick = () => navigate({ type: 'home' });
    root.querySelectorAll('[data-song-jump-pl]').forEach((el) => {
      el.onclick = () => navigate({ type: 'playlist', playlistId: el.getAttribute('data-song-jump-pl') });
    });
    document.getElementById('btn-song-play').onclick = () =>
      togglePlayTrack(canAccessPlaylist ? playlist.songs : [song], song);
    document.getElementById('btn-song-copy').onclick = () => copyLink('song=' + encodeURIComponent(song.id));
    const mzBtn = document.getElementById('btn-song-mz');
    if (mzBtn) {
      mzBtn.onclick = () => {
        if (state.merkzettel.includes(song.id)) {
          state.merkzettel = state.merkzettel.filter((x) => x !== song.id);
          toast(t('toast.shortlistRemoved'));
        } else {
          state.merkzettel.push(song.id);
          toast(t('toast.shortlistAdded'));
        }
        renderTopbar();
        renderMain();
      };
    }
    const transferBtn = document.getElementById('btn-song-transfer');
    if (transferBtn) {
      transferBtn.onclick = () => openTransferSongsModal([song.id], playlist.id, song.title);
    }
    const regen = document.getElementById('btn-song-regen');
    if (regen) {
      regen.onclick = async () => {
        const seed = song.originalName + '|' + Date.now();
        const png = window.SVCoverGen.generateDataUrl(seed, 'song');
        await api('update_song', { id: song.id, coverSeed: seed, coverPng: png });
        await loadState();
        toast(t('toast.songCoverUpdated'));
      };
    }
  }

  function renderTagsView(root) {
    if (!state.isAdmin) {
      navigate({ type: 'home' });
      return;
    }
    const presets = ['#ff2e93', '#ffb32c', '#9b2cff', '#38bdf8', '#34d399', '#fb7185', '#f97316', '#a78bfa'];
    const usageCounts = {};
    state.playlists.forEach((pl) => {
      (pl.songs || []).forEach((s) => {
        (s.tags || []).forEach((tid) => {
          usageCounts[tid] = (usageCounts[tid] || 0) + 1;
        });
      });
    });

    root.innerHTML = `
      <div class="section-head">
        <div>
          <h1 class="section-title">${esc(t('tags.title'))}</h1>
          <div style="font-size:13px;color:var(--text-2);margin-top:4px;">${esc(t('tags.subtitle'))}</div>
        </div>
      </div>
      <div class="card-panel">
        <form id="tag-create-form" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
          <input class="input" id="new-tag-name" placeholder="${esc(t('tags.inputPlaceholder'))}" style="flex:1;min-width:220px;" required />
          <div style="display:flex;gap:6px;align-items:center;" id="color-picks">
            ${presets.map((c, idx) => `<button type="button" data-pick-c="${c}" style="width:26px;height:26px;border-radius:6px;background:${c};border:2px solid ${idx === 0 ? '#fff' : 'transparent'};cursor:pointer;" title="${c}"></button>`).join('')}
            <input type="color" id="new-tag-color-custom" value="${presets[0]}" class="color-picker-swatch" title="${esc(t('tags.customColor'))}" />
          </div>
          <input type="hidden" id="new-tag-color" value="${presets[0]}" />
          <button class="btn btn-primary" type="submit">${ic('plus', 15)}<span>${esc(t('tags.createFull'))}</span></button>
        </form>
      </div>
      ${state.tags.length > 1 ? `
        <div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;font-size:12px;color:var(--text-3);margin-bottom:8px;">
          ${ic('grip', 14)}<span>${esc(t('home.dragHint'))}</span>
        </div>
      ` : ''}
      <div class="track-list">
        ${state.tags.length === 0 ? `<div style="padding:28px;text-align:center;color:var(--text-2);font-size:14px;">${esc(t('tags.empty'))}</div>` : state.tags.map((tg) => {
          const count = usageCounts[tg.id] || 0;
          const isEditing = state.editingTagId === tg.id;
          const canDragTags = state.tags.length > 1 && !state.editingTagId;
          if (isEditing) {
            const curCol = state.editTagColor || tg.color || presets[0];
            return `
              <div class="track-row tag-edit-row" style="grid-template-columns:1fr;background:var(--accent-soft);">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                  <input class="input" id="edit-tag-name" value="${esc(state.editTagName)}" style="flex:1;min-width:180px;" />
                  <div style="display:flex;gap:6px;align-items:center;" id="edit-color-picks">
                    ${presets.map((c) => `<button type="button" data-edit-pick-c="${c}" style="width:24px;height:24px;border-radius:6px;background:${c};border:2px solid ${curCol.toLowerCase() === c.toLowerCase() ? '#fff' : 'transparent'};cursor:pointer;" title="${c}"></button>`).join('')}
                    <input type="color" id="edit-tag-color-custom" value="${esc(curCol)}" class="color-picker-swatch" title="${esc(t('tags.customColor'))}" />
                  </div>
                  <div class="track-actions">
                    <button class="btn btn-primary" type="button" id="btn-save-tag">${ic('check', 14)}<span>${esc(t('tags.save'))}</span></button>
                    <button class="btn" type="button" id="btn-cancel-tag">${esc(t('tags.cancel'))}</button>
                  </div>
                </div>
              </div>
            `;
          }
          return `
            <div class="track-row" data-tag-id="${esc(tg.id)}" ${canDragTags ? 'draggable="true"' : ''} style="grid-template-columns:${state.tags.length > 1 ? '22px ' : ''}22px minmax(0,1fr) auto;">
              ${state.tags.length > 1 ? `<div><span class="drag-handle" style="${canDragTags ? '' : 'opacity:0.3;cursor:default;'}" title="${esc(t('home.dragToSort'))}">${ic('grip', 15)}</span></div>` : ''}
              <button type="button" data-edit-tag="${esc(tg.id)}" title="${esc(t('tags.editColorTitle'))}" style="width:16px;height:16px;border-radius:4px;border:1px solid rgba(255,255,255,0.22);background:${esc(tg.color)};cursor:pointer;padding:0;"></button>
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(tg.name)}</span>
                <span class="mono" style="font-size:12px;color:var(--text-3);">${count} ${esc(count === 1 ? t('home.songSingular') : t('home.songPlural'))}</span>
              </div>
              <div class="track-actions">
                <button class="btn" type="button" data-edit-tag="${esc(tg.id)}">${ic('pencil', 14)}<span>${esc(t('tags.edit'))}</span></button>
                <button class="btn btn-danger" type="button" data-del-tag="${esc(tg.id)}">${ic('trash', 14)}<span>${esc(t('tags.delete'))}</span></button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const newColorHidden = document.getElementById('new-tag-color');
    const newColorCustom = document.getElementById('new-tag-color-custom');
    const syncCreateColorUI = (hex) => {
      newColorHidden.value = hex;
      newColorCustom.value = hex;
      root.querySelectorAll('[data-pick-c]').forEach((x) => {
        x.style.borderColor = x.getAttribute('data-pick-c').toLowerCase() === hex.toLowerCase() ? '#fff' : 'transparent';
      });
    };
    root.querySelectorAll('[data-pick-c]').forEach((b) => {
      b.onclick = () => syncCreateColorUI(b.getAttribute('data-pick-c'));
    });
    newColorCustom.oninput = (e) => syncCreateColorUI(e.target.value);

    document.getElementById('tag-create-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('new-tag-name').value.trim();
      const color = newColorHidden.value;
      if (!name) return;
      await api('create_tag', { name, color });
      await loadState();
      toast(t('toast.tagCreated', { name }));
    };

    if (state.editingTagId) {
      const editNameEl = document.getElementById('edit-tag-name');
      const editColorCustom = document.getElementById('edit-tag-color-custom');
      const syncEditColorUI = (hex) => {
        state.editTagColor = hex;
        if (editColorCustom) editColorCustom.value = hex;
        root.querySelectorAll('[data-edit-pick-c]').forEach((x) => {
          x.style.borderColor = x.getAttribute('data-edit-pick-c').toLowerCase() === hex.toLowerCase() ? '#fff' : 'transparent';
        });
      };
      root.querySelectorAll('[data-edit-pick-c]').forEach((b) => {
        b.onclick = () => syncEditColorUI(b.getAttribute('data-edit-pick-c'));
      });
      if (editColorCustom) {
        editColorCustom.oninput = (e) => syncEditColorUI(e.target.value);
      }
      if (editNameEl) {
        editNameEl.focus();
        editNameEl.oninput = (e) => {
          state.editTagName = e.target.value;
        };
      }
      const saveEdit = async () => {
        const name = (editNameEl ? editNameEl.value : state.editTagName).trim();
        if (!name) return;
        const id = state.editingTagId;
        const color = state.editTagColor;
        state.editingTagId = null;
        await api('update_tag', { id, name, color });
        await loadState();
        toast(t('toast.tagUpdated'));
      };
      const cancelEdit = () => {
        state.editingTagId = null;
        renderMain();
      };
      if (editNameEl) {
        editNameEl.onkeydown = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveEdit();
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit();
          }
        };
      }
      const saveBtn = document.getElementById('btn-save-tag');
      const cancelBtn = document.getElementById('btn-cancel-tag');
      if (saveBtn) saveBtn.onclick = saveEdit;
      if (cancelBtn) cancelBtn.onclick = cancelEdit;
    }

    root.querySelectorAll('[data-edit-tag]').forEach((b) => {
      b.onclick = () => {
        const tag = state.tags.find((item) => item.id === b.getAttribute('data-edit-tag'));
        if (!tag) return;
        state.editingTagId = tag.id;
        state.editTagName = tag.name;
        state.editTagColor = tag.color || presets[0];
        renderMain();
      };
    });
    root.querySelectorAll('[data-del-tag]').forEach((b) => {
      b.onclick = async () => {
        const id = b.getAttribute('data-del-tag');
        const tag = state.tags.find((item) => item.id === id);
        if (!tag) return;
        if (!confirm(t('modal.deleteTagMsg', { name: tag.name }))) return;
        if (state.editingTagId === id) state.editingTagId = null;
        await api('delete_tag', { id });
        await loadState();
        toast(t('toast.tagDeleted'));
      };
    });

    if (state.tags.length > 1 && !state.editingTagId) {
      root.querySelectorAll('.track-row[data-tag-id]').forEach((row) => {
        const tid = row.getAttribute('data-tag-id');
        row.ondragstart = (e) => {
          e.dataTransfer.setData('text/plain', tid);
          row.style.opacity = '0.5';
        };
        row.ondragend = () => {
          row.style.opacity = '';
          root.querySelectorAll('.track-row.drag-over').forEach((el) => el.classList.remove('drag-over'));
        };
        row.ondragover = (e) => {
          e.preventDefault();
          row.classList.add('drag-over');
        };
        row.ondragleave = () => row.classList.remove('drag-over');
        row.ondrop = async (e) => {
          e.preventDefault();
          row.classList.remove('drag-over');
          const fromId = e.dataTransfer.getData('text/plain');
          if (!fromId || fromId === tid) return;
          const ids = state.tags.map((tg) => tg.id);
          const fi = ids.indexOf(fromId);
          const ti = ids.indexOf(tid);
          if (fi < 0 || ti < 0) return;
          ids.splice(ti, 0, ids.splice(fi, 1)[0]);
          const byId = new Map(state.tags.map((tg) => [tg.id, tg]));
          state.tags = ids.map((id) => byId.get(id)).filter(Boolean);
          renderMain();
          await api('reorder_tags', { ids });
          await loadState();
        };
      });
    }
  }

  function renderSettingsView(root) {
    if (!state.isAdmin) {
      navigate({ type: 'home' });
      return;
    }
    const st = state.stats || {
      playlistCount: state.playlists.length,
      songCount: state.playlists.reduce((a, p) => a + p.songs.length, 0),
      tagCount: state.tags.length,
      shareCount: state.shares.length,
      songsBytes: 0,
      coversBytes: 0,
      dataBytes: 0,
      totalBytes: 0,
    };
    const themes = [
      {
        id: 'midnight',
        name: t('theme.midnight.name'),
        desc: t('theme.midnight.desc'),
        bg: '#090612',
        surface: '#1a112d',
        accents: ['#ffb32c', '#ff2e93', '#9b2cff'],
      },
      {
        id: 'abyss',
        name: t('theme.abyss.name'),
        desc: t('theme.abyss.desc'),
        bg: '#050c12',
        surface: '#122332',
        accents: ['#2dd4bf', '#0ea5e9', '#6366f1'],
      },
      {
        id: 'ember',
        name: t('theme.ember.name'),
        desc: t('theme.ember.desc'),
        bg: '#0d0908',
        surface: '#231814',
        accents: ['#fcd34d', '#f97316', '#e11d48'],
      },
    ];

    root.innerHTML = `
      <div class="section-head">
        <div>
          <h1 class="section-title">${esc(t('settings.title'))}</h1>
          <div style="font-size:13px;color:var(--text-2);margin-top:4px;">${esc(t('settings.subtitle'))}</div>
        </div>
      </div>

      <div class="card-panel">
        <h2 style="display:flex;align-items:center;gap:8px;font-size:17px;margin-bottom:14px;"><span style="color:var(--gold);display:inline-flex;">${ic('hardDrive', 18)}</span><span>${esc(t('settings.systemInfo'))}</span></h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">${esc(t('settings.playlists'))}</div>
            <div class="stat-value">${st.playlistCount}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${esc(t('settings.totalSongs'))}</div>
            <div class="stat-value">${st.songCount}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${esc(t('settings.songsStorage'))}</div>
            <div class="stat-value" style="color:var(--gold);">${esc(fmtBytes(st.songsBytes))}</div>
            <div class="stat-sub">${esc(t('settings.folderMusic'))}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">${esc(t('settings.coversStorage'))}</div>
            <div class="stat-value" style="color:var(--magenta);">${esc(fmtBytes(st.coversBytes))}</div>
            <div class="stat-sub">${esc(t('settings.folderCovers'))}</div>
          </div>
        </div>
        <div class="meta-line" style="font-size:12px;">
          <span>${esc(t('settings.totalUsed'))}: <strong class="mono" style="color:#fff;">${esc(fmtBytes(st.totalBytes))}</strong></span>
          <span>·</span>
          <span><strong class="mono" style="color:#fff;">${st.tagCount}</strong> ${esc(t('nav.tags'))}</span>
          <span>·</span>
          <span><strong class="mono" style="color:#fff;">${st.shareCount}</strong> ${esc(t('settings.virtualPlaylists'))}</span>
          <span>·</span>
          <span>${esc(t('settings.jsonData'))} <strong class="mono" style="color:#fff;">${esc(fmtBytes(st.dataBytes))}</strong></span>
        </div>
      </div>

      <div class="card-panel">
        <h2 style="display:flex;align-items:center;gap:8px;font-size:17px;margin-bottom:6px;"><span style="color:var(--gold);display:inline-flex;">${ic('globe', 18)}</span><span>${esc(t('settings.languageLabel'))}</span></h2>
        <p style="font-size:13px;color:var(--text-2);margin:0 0 14px;">${esc(t('settings.languageDesc'))}</p>
        <div class="lang-pills">
          ${state.availableLanguages.map((lang) => {
            const active = state.language === lang.code;
            return `<button type="button" class="lang-btn ${active ? 'active' : ''}" data-select-lang="${esc(lang.code)}">
              ${active ? ic('check', 14) : ''}
              <span>${esc(lang.label)}</span>
              <span class="mono" style="font-size:11px;opacity:.7;text-transform:uppercase;">${esc(lang.code)}</span>
            </button>`;
          }).join('')}
        </div>
      </div>

      <div class="card-panel">
        <h2 style="display:flex;align-items:center;gap:8px;font-size:17px;margin-bottom:6px;"><span style="color:var(--gold);display:inline-flex;">${ic('palette', 18)}</span><span>${esc(t('settings.themeTitle'))}</span></h2>
        <p style="font-size:13px;color:var(--text-2);margin:0 0 14px;">${esc(t('settings.themeDesc'))}</p>
        <div class="theme-grid">
          ${themes.map((th) => {
            const active = state.theme === th.id;
            return `
              <button type="button" class="theme-card ${active ? 'active' : ''}" data-select-theme="${th.id}">
                <div class="theme-preview" style="background:linear-gradient(135deg, ${th.bg} 0%, ${th.surface} 100%);">
                  <div class="theme-dots">
                    ${th.accents.map((c) => `<span class="theme-dot" style="background:${c}"></span>`).join('')}
                  </div>
                  <div class="theme-bar" style="background:linear-gradient(90deg, ${th.accents[0]}, ${th.accents[1]}, ${th.accents[2]});"></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px;color:#fff;">
                  <span>${esc(th.name)}</span>
                  <span style="color:var(--gold);font-size:13px;display:inline-flex;align-items:center;gap:4px;">${active ? ic('check', 14) + '<span>' + esc(t('settings.themeActive')) + '</span>' : ''}</span>
                </div>
                <div style="font-size:12px;color:var(--text-2);margin-top:4px;">${esc(th.desc)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card-panel" style="max-width:560px;">
        <h2 style="font-size:17px;margin-bottom:14px;">${esc(t('settings.accountTitle'))}</h2>
        <form id="settings-form">
          <div class="form-group">
            <label>${esc(t('settings.siteTitle'))}</label>
            <input class="input" id="set-title" value="${esc(state.siteTitle)}" />
          </div>
          <hr style="border:none;border-top:1px solid var(--border);margin:20px 0;" />
          <div style="font-weight:700;margin-bottom:12px;">${esc(t('settings.changeLogin'))}</div>
          <div class="form-group">
            <label>${esc(t('settings.currentPassword'))}</label>
            <input class="input" type="password" id="set-cur-pass" />
          </div>
          <div class="form-group">
            <label>${esc(t('settings.username'))}</label>
            <input class="input" id="set-new-user" value="${esc(state.adminUsername)}" />
          </div>
          <div class="form-group">
            <label>${esc(t('settings.newPassword'))}</label>
            <input class="input" type="password" id="set-new-pass" placeholder="${esc(t('settings.newPasswordPlaceholder'))}" />
          </div>
          <button class="btn btn-primary" type="submit">${esc(t('settings.save'))}</button>
        </form>
      </div>
    `;

    root.querySelectorAll('[data-select-lang]').forEach((btn) => {
      btn.onclick = async () => {
        const nextLang = btn.getAttribute('data-select-lang');
        if (!nextLang || nextLang === state.language) return;
        try {
          await api('update_settings', { language: nextLang });
          await loadState();
          toast(t('toast.languageSaved'));
        } catch (err) {
          toast(err.message);
        }
      };
    });

    root.querySelectorAll('[data-select-theme]').forEach((btn) => {
      btn.onclick = async () => {
        const nextTheme = btn.getAttribute('data-select-theme');
        if (!nextTheme || nextTheme === state.theme) return;
        state.theme = nextTheme;
        document.documentElement.dataset.theme = nextTheme;
        renderMain();
        try {
          await api('update_settings', { theme: nextTheme });
          await loadState();
          toast(t('toast.themeSaved'));
        } catch (err) {
          toast(err.message);
        }
      };
    });

    document.getElementById('settings-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api('update_settings', {
          siteTitle: document.getElementById('set-title').value.trim(),
          theme: state.theme,
          language: state.language,
          currentPassword: document.getElementById('set-cur-pass').value,
          newUsername: document.getElementById('set-new-user').value.trim(),
          newPassword: document.getElementById('set-new-pass').value,
        });
        await loadState();
        toast(t('toast.settingsSaved'));
      } catch (err) {
        toast(err.message);
      }
    };
  }

  function renderDrawer() {
    const root = document.getElementById('drawer-root');
    if (!state.drawerOpen || !state.isAdmin) {
      root.innerHTML = '';
      return;
    }
    const sMap = allSongsMap();
    const selected = state.merkzettel.map((id) => sMap.get(id)).filter(Boolean);

    root.innerHTML = `
      <div class="drawer-backdrop" id="drawer-bg">
        <div class="drawer-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2 style="font-size:20px;">${esc(t('shortlist.title'))} (${selected.length})</h2>
            <button class="btn btn-icon" id="drawer-close">${ic('x', 16)}</button>
          </div>
          <p style="font-size:13px;color:var(--text-2);margin:0;">${esc(t('shortlist.desc'))}</p>

          ${selected.length === 0 ? `<div class="card-panel" style="font-size:13px;color:var(--text-2);text-align:center;">${esc(t('shortlist.empty'))}</div>` : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${selected.map(({ song, playlist }) => `
                <div style="display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);">
                  <img src="${esc(coverUrl(song, 'song'))}" style="width:36px;height:36px;border-radius:6px;object-fit:cover;" />
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(song.title)}</div>
                    <div style="font-size:11px;color:var(--text-2);">${esc(playlist.name)}</div>
                  </div>
                  <button class="icon-act" data-mz-rm="${esc(song.id)}">${ic('x', 14)}</button>
                </div>
              `).join('')}
            </div>
            <div class="form-group" style="margin-top:8px;">
              <label>${esc(t('shortlist.shareTitleLabel'))}</label>
              <input class="input" id="share-title" placeholder="${esc(t('shortlist.shareTitlePlaceholder'))}" />
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary" id="btn-create-share" style="flex:1;">${esc(t('shortlist.createBtn'))}</button>
              <button class="btn" id="btn-clear-mz">${esc(t('shortlist.clear'))}</button>
            </div>
          `}

          <hr style="border:none;border-top:1px solid var(--border);margin:8px 0;" />
          <h3 style="font-size:15px;">${esc(t('shortlist.createdTitle'))} (${state.shares.length})</h3>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${state.shares.length === 0 ? `<div style="font-size:12px;color:var(--text-2);">${esc(t('shortlist.createdEmpty'))}</div>` : state.shares.map((sh) => `
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="min-width:0;">
                  <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;" data-open-share="${esc(sh.id)}">${esc(sh.title)}</div>
                  <div style="font-size:11px;color:var(--text-2);">${sh.songIds.length} ${esc(sh.songIds.length === 1 ? t('home.songSingular') : t('home.songPlural'))} · ${fmtDate(sh.createdAt)}</div>
                </div>
                <div style="display:flex;gap:4px;">
                  <button class="icon-act" data-copy-share="${esc(sh.id)}" title="${esc(t('playlist.copyLink'))}">${ic('link', 14)}</button>
                  <button class="icon-act" data-del-share="${esc(sh.id)}" title="${esc(t('playlist.delete'))}">${ic('trash', 14)}</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    document.getElementById('drawer-bg').onclick = (e) => {
      if (e.target.id === 'drawer-bg') {
        state.drawerOpen = false;
        renderDrawer();
      }
    };
    document.getElementById('drawer-close').onclick = () => {
      state.drawerOpen = false;
      renderDrawer();
    };
    root.querySelectorAll('[data-mz-rm]').forEach((b) => {
      b.onclick = () => {
        state.merkzettel = state.merkzettel.filter((x) => x !== b.getAttribute('data-mz-rm'));
        renderTopbar();
        renderDrawer();
        renderMain();
      };
    });
    const clr = document.getElementById('btn-clear-mz');
    if (clr) {
      clr.onclick = () => {
        state.merkzettel = [];
        renderTopbar();
        renderDrawer();
        renderMain();
      };
    }
    const crt = document.getElementById('btn-create-share');
    if (crt) {
      crt.onclick = async () => {
        const title = document.getElementById('share-title').value.trim();
        const res = await api('create_share', { title, songIds: state.merkzettel });
        state.merkzettel = [];
        await loadState();
        renderDrawer();
        copyLink('share=' + encodeURIComponent(res.share.id));
        toast(t('toast.shareCreated'));
      };
    }
    root.querySelectorAll('[data-open-share]').forEach((el) => {
      el.onclick = () => {
        state.drawerOpen = false;
        renderDrawer();
        navigate({ type: 'share', shareId: el.getAttribute('data-open-share') });
      };
    });
    root.querySelectorAll('[data-copy-share]').forEach((el) => {
      el.onclick = () => copyLink('share=' + encodeURIComponent(el.getAttribute('data-copy-share')));
    });
    root.querySelectorAll('[data-del-share]').forEach((el) => {
      el.onclick = async () => {
        await api('delete_share', { id: el.getAttribute('data-del-share') });
        await loadState();
        renderDrawer();
        toast(t('toast.shareDeleted'));
      };
    });
  }

  function renderPlayer() {
    const bar = document.getElementById('player-bar');
    const track = currentTrack();
    if (!track) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const repeatTitle =
      player.repeat === 'one'
        ? t('player.repeatOne')
        : player.repeat === 'all'
        ? t('player.repeatAll')
        : t('player.repeatOff');
    bar.innerHTML = `
      <div class="player-inner">
        <div class="player-track">
          <img src="${esc(coverUrl(track, 'song'))}" alt="${esc(track.title)}" />
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;" id="pl-cur-title">${esc(track.title)}</div>
            <div style="font-size:12px;color:var(--text-2);" class="mono">${fmtDur(track.duration)}</div>
          </div>
        </div>
        <div class="player-center">
          <div class="player-controls">
            <button class="icon-act ${player.shuffle ? 'active' : ''}" id="p-shuf" title="${esc(t('player.shuffle'))}">${ic('shuffle', 15)}</button>
            <button class="icon-act" id="p-prev" title="${esc(t('player.prev'))}">${ic('skipBack', 16)}</button>
            <button class="play-circle" id="p-toggle">${player.isPlaying ? ic('pause', 17) : ic('play', 17)}</button>
            <button class="icon-act" id="p-next" title="${esc(t('player.next'))}">${ic('skipForward', 16)}</button>
            <button class="icon-act ${player.repeat !== 'off' ? 'active' : ''}" id="p-rep" title="${esc(repeatTitle)}">${player.repeat === 'one' ? ic('repeat1', 15) : ic('repeat', 15)}</button>
          </div>
          <div class="seek-row">
            <span id="sv-cur" class="mono">${fmtDur(player.audio.currentTime)}</span>
            <input type="range" id="sv-seek" min="0" max="${Math.floor(player.audio.duration || track.duration || 100)}" value="${Math.floor(player.audio.currentTime || 0)}" />
            <span id="sv-dur" class="mono">${fmtDur(player.audio.duration || track.duration)}</span>
          </div>
        </div>
        <div class="player-right">
          <span style="color:var(--text-2);display:inline-flex;">${ic('volume', 15)}</span>
          <input type="range" id="p-vol" min="0" max="1" step="0.02" value="${player.volume}" />
          ${isSongDownloadable(track) ? `<a class="icon-act" href="${esc(streamUrl(track, true))}" download title="${esc(t('player.downloadCurrent'))}">${ic('download', 15)}</a>` : ''}
        </div>
      </div>
    `;
    document.getElementById('pl-cur-title').onclick = () => navigate({ type: 'song', songId: track.id });
    document.getElementById('p-toggle').onclick = () => {
      if (player.audio.paused) {
        player.audio.play();
        player.isPlaying = true;
      } else {
        player.audio.pause();
        player.isPlaying = false;
      }
      renderPlayer();
      renderMain();
    };
    document.getElementById('p-prev').onclick = prevTrack;
    document.getElementById('p-next').onclick = nextTrack;
    document.getElementById('p-shuf').onclick = () => {
      player.shuffle = !player.shuffle;
      renderPlayer();
    };
    document.getElementById('p-rep').onclick = () => {
      player.repeat = player.repeat === 'off' ? 'all' : player.repeat === 'all' ? 'one' : 'off';
      renderPlayer();
    };
    document.getElementById('sv-seek').oninput = (e) => {
      player.audio.currentTime = Number(e.target.value);
    };
    document.getElementById('p-vol').oninput = (e) => {
      player.volume = Number(e.target.value);
      player.audio.volume = player.volume;
    };
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  function openAuthModal() {
    const root = document.getElementById('modal-root');
    const isSetup = state.setupRequired;
    root.innerHTML = `
      <div class="modal-backdrop" id="m-bg">
        <div class="modal-card">
          <h2 style="margin-bottom:8px;">${esc(isSetup ? t('modal.setupTitle') : t('modal.loginTitle'))}</h2>
          <p style="font-size:13px;color:var(--text-2);margin-top:0;margin-bottom:18px;">
            ${esc(isSetup ? t('modal.setupDesc') : t('modal.loginDesc'))}
          </p>
          <form id="auth-form">
            ${isSetup ? `<div class="form-group"><label>${esc(t('settings.siteTitle'))}</label><input class="input" id="a-title" value="${esc(state.siteTitle)}" placeholder="${esc(t('modal.siteTitlePlaceholder'))}" /></div>` : ''}
            <div class="form-group"><label>${esc(t('modal.username'))}</label><input class="input" id="a-user" placeholder="${esc(t('modal.usernamePlaceholder'))}" required autofocus /></div>
            <div class="form-group"><label>${esc(t('modal.password'))}</label><input class="input" type="password" id="a-pass" placeholder="${esc(t('modal.passwordPlaceholder'))}" required /></div>
            <div id="a-err" style="color:#fda4af;font-size:13px;margin-bottom:10px;"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn" id="m-cancel">${esc(t('modal.cancel'))}</button>
              <button type="submit" class="btn btn-primary">${esc(isSetup ? t('modal.setupSubmit') : t('modal.loginSubmit'))}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('m-bg').onclick = (e) => {
      if (e.target.id === 'm-bg') closeModal();
    };
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('auth-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const payload = {
          username: document.getElementById('a-user').value.trim(),
          password: document.getElementById('a-pass').value,
        };
        if (isSetup) payload.siteTitle = document.getElementById('a-title').value.trim() || 'VolDApp';
        await api(isSetup ? 'setup' : 'login', payload);
        closeModal();
        await loadState();
        toast(isSetup ? t('toast.setupSuccess') : t('toast.loginSuccess'));
      } catch (err) {
        document.getElementById('a-err').textContent = err.message;
      }
    };
  }

  function openNewPlaylistModal() {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="m-bg">
        <div class="modal-card">
          <h2 style="margin-bottom:16px;">${esc(t('modal.newPlaylistTitle'))}</h2>
          <form id="pl-form">
            <div class="form-group"><label>${esc(t('modal.playlistNameLabel'))}</label><input class="input" id="pl-name" placeholder="${esc(t('modal.playlistNamePlaceholder'))}" required autofocus /></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn" id="m-cancel">${esc(t('modal.cancel'))}</button>
              <button type="submit" class="btn btn-primary">${esc(t('modal.create'))}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('m-bg').onclick = (e) => {
      if (e.target.id === 'm-bg') closeModal();
    };
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('pl-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('pl-name').value.trim();
      if (!name) return;
      const seed = name + '|' + Date.now();
      const coverPng = window.SVCoverGen.generateDataUrl(seed, 'playlist');
      const res = await api('create_playlist', { name, coverSeed: seed, coverPng });
      closeModal();
      await loadState();
      navigate({ type: 'playlist', playlistId: res.playlist.id });
      toast(t('toast.playlistCreated', { name }));
    };
  }

  function openRenamePlaylistModal(pl) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="m-bg">
        <div class="modal-card">
          <h2 style="margin-bottom:16px;">${esc(t('modal.renamePlaylistTitle'))}</h2>
          <form id="pl-ren-form">
            <div class="form-group"><label>${esc(t('modal.newNameLabel'))}</label><input class="input" id="pl-ren-name" value="${esc(pl.name)}" required autofocus /></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn" id="m-cancel">${esc(t('modal.cancel'))}</button>
              <button type="submit" class="btn btn-primary">${esc(t('modal.save'))}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('m-bg').onclick = (e) => {
      if (e.target.id === 'm-bg') closeModal();
    };
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('pl-ren-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('pl-ren-name').value.trim();
      if (!name) return;
      await api('update_playlist', { id: pl.id, name });
      closeModal();
      await loadState();
      toast(t('toast.playlistRenamed'));
    };
  }

  function openDuplicatePlaylistModal(pl) {
    const root = document.getElementById('modal-root');
    const defaultName = pl.name + ' (' + t('playlist.copySuffix') + ')';
    root.innerHTML = `
      <div class="modal-backdrop" id="m-bg">
        <div class="modal-card">
          <h2 style="margin-bottom:16px;">${esc(t('modal.duplicatePlaylistTitle'))}</h2>
          <form id="pl-dup-form">
            <div class="form-group"><label>${esc(t('modal.playlistNameLabel'))}</label><input class="input" id="pl-dup-name" value="${esc(defaultName)}" required autofocus /></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn" id="m-cancel">${esc(t('modal.cancel'))}</button>
              <button type="submit" class="btn btn-primary" id="pl-dup-submit">${esc(t('modal.duplicateConfirm'))}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.getElementById('m-bg').onclick = (e) => {
      if (e.target.id === 'm-bg') closeModal();
    };
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('pl-dup-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('pl-dup-name').value.trim();
      if (!name) return;
      const submitBtn = document.getElementById('pl-dup-submit');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = t('modal.pleaseWait');
      }
      try {
        const res = await api('duplicate_playlist', { id: pl.id, name });
        closeModal();
        await loadState();
        navigate({ type: 'playlist', playlistId: res.playlist.id });
        toast(t('toast.playlistDuplicated', { name: res.playlist.name }));
      } catch (err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = t('modal.duplicateConfirm');
        }
        toast(err.message);
      }
    };
  }

  function openTransferSongsModal(songIds, sourcePlaylistId, songTitle) {
    if (!songIds || !songIds.length) return;
    const otherPlaylists = state.playlists.filter((p) => p.id !== sourcePlaylistId);
    let mode = otherPlaylists.length > 0 ? 'move' : 'copy';
    let targetId = (mode === 'move' ? otherPlaylists : state.playlists)[0]?.id || '';

    const renderModal = () => {
      const available = mode === 'move' ? otherPlaylists : state.playlists;
      if (!available.some((p) => p.id === targetId)) {
        targetId = available[0]?.id || '';
      }
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop" id="m-bg">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <h2>${esc(songIds.length === 1 ? t('modal.transferSingleTitle') : t('modal.transferTitle'))}</h2>
              <button type="button" class="icon-act" id="m-x">${ic('x', 16)}</button>
            </div>
            <p style="font-size:13px;color:var(--text-2);margin:0 0 16px;">
              ${esc(songIds.length === 1 && songTitle ? songTitle : t('modal.transferCountHint', { count: songIds.length }))}
            </p>
            <form id="transfer-form">
              <div class="form-group">
                <label>${esc(t('modal.transferModeLabel'))}</label>
                <div class="transfer-mode-grid">
                  <button type="button" class="btn ${mode === 'move' ? 'btn-private-active' : ''}" id="tr-mode-move">${ic('folderInput', 14)}<span>${esc(t('modal.transferMove'))}</span></button>
                  <button type="button" class="btn ${mode === 'copy' ? 'btn-private-active' : ''}" id="tr-mode-copy">${ic('copy', 14)}<span>${esc(t('modal.transferCopy'))}</span></button>
                </div>
              </div>
              <div class="form-group">
                <label>${esc(t('modal.transferTargetLabel'))}</label>
                ${available.length === 0
                  ? `<div style="padding:12px;border-radius:10px;border:1px solid var(--border);background:var(--bg);font-size:12px;color:var(--text-2);">${esc(t('modal.transferNoOtherPlaylists'))}</div>`
                  : `<select class="select" id="tr-target" style="width:100%;">
                      ${available.map((pl) => `<option value="${esc(pl.id)}" ${pl.id === targetId ? 'selected' : ''}>${esc(pl.name)} (${pl.songs.length})</option>`).join('')}
                    </select>`}
              </div>
              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
                <button type="button" class="btn" id="m-cancel">${esc(t('modal.cancel'))}</button>
                <button type="submit" class="btn btn-primary" id="tr-submit" ${!targetId ? 'disabled' : ''}>${esc(mode === 'move' ? t('modal.transferMove') : t('modal.transferCopy'))}</button>
              </div>
            </form>
          </div>
        </div>
      `;
      document.getElementById('m-bg').onclick = (e) => {
        if (e.target.id === 'm-bg') closeModal();
      };
      document.getElementById('m-x').onclick = closeModal;
      document.getElementById('m-cancel').onclick = closeModal;
      document.getElementById('tr-mode-move').onclick = () => {
        mode = 'move';
        renderModal();
      };
      document.getElementById('tr-mode-copy').onclick = () => {
        mode = 'copy';
        renderModal();
      };
      const targetSel = document.getElementById('tr-target');
      if (targetSel) {
        targetSel.onchange = (e) => {
          targetId = e.target.value;
        };
      }
      document.getElementById('transfer-form').onsubmit = async (e) => {
        e.preventDefault();
        if (!targetId) return;
        const submitBtn = document.getElementById('tr-submit');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = t('modal.pleaseWait');
        }
        try {
          const res = await api('transfer_songs', {
            songIds,
            targetPlaylistId: targetId,
            mode,
          });
          state.selectedSongIds = [];
          closeModal();
          await loadState();
          toast(
            t(mode === 'move' ? 'toast.songsMoved' : 'toast.songsCopied', {
              count: res.count || songIds.length,
              playlist: res.targetPlaylistName || '',
            })
          );
        } catch (err) {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = mode === 'move' ? t('modal.transferMove') : t('modal.transferCopy');
          }
          toast(err.message);
        }
      };
    };

    renderModal();
  }

  function render() {
    renderTopbar();
    renderMain();
    renderPlayer();
  }

  window.addEventListener('popstate', () => {
    navigate(parseRoute(), false);
  });

  state.view = parseRoute();
  loadState().then(() => {
    if (state.view.type === 'share') loadPublicShare(state.view.shareId);
    else if (state.view.type === 'playlist' && !state.playlists.some((p) => p.id === state.view.playlistId)) {
      loadDirectPlaylist(state.view.playlistId);
    } else if (state.view.type === 'song' && !allSongsMap().has(state.view.songId)) {
      loadDirectSong(state.view.songId);
    }
    if (state.setupRequired) openAuthModal();
  });
})();
