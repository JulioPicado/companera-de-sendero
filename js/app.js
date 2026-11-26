(function () {
  const CACHE = 'companera-v1';
  const app = document.getElementById('app');
  let copy = null;
  let lang = localStorage.getItem('companera-lang') === 'en' ? 'en' : 'es';
  let heard = loadHeard();
  let online = navigator.onLine;
  let packageReady = false;
  let lockRender = false;
  let swReady = null;

  function loadHeard() {
    try {
      const parsed = JSON.parse(localStorage.getItem('companera-heard') || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function t() {
    return copy.ui[lang];
  }

  function stops() {
    return copy.stops;
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function fill(template, map) {
    return String(template).replace(/\{(\w+)\}/g, (_, key) => (map[key] == null ? '' : map[key]));
  }

  function fmt(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    const whole = Math.max(0, Math.floor(seconds));
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function route() {
    const parts = (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean);
    if (parts[0] === 'parada' && parts[1]) return { name: 'parada', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'preparar' || parts[0] === 'recorrido' || parts[0] === 'codigos') {
      return { name: parts[0] };
    }
    return { name: 'home' };
  }

  function assetList() {
    const shell = [
      './',
      './index.html',
      './css/app.css',
      './js/app.js',
      './js/qrcode.js',
      './content/copy.json',
      './manifest.webmanifest',
      './favicon.svg',
      './icons/icon-192.png',
      './icons/icon-512.png'
    ];
    const audio = [];
    stops().forEach((stop) => {
      audio.push('./audio/es/' + stop.id + '.wav');
      audio.push('./audio/en/' + stop.id + '.wav');
    });
    return shell.concat(audio);
  }

  function markSvg() {
    return '<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#f3efe4"/><path d="M20 26h24M23 34h18M26 42h12" stroke="#145e59" stroke-width="3.5" stroke-linecap="round"/><circle cx="44" cy="46" r="3" fill="#9a3c1c"/></svg>';
  }

  function langSwitch() {
    const ui = t();
    return '<div class="langs" role="group" aria-label="' + esc(ui.langLabel) + '">'
      + '<button type="button" data-lang="es" aria-pressed="' + (lang === 'es') + '">Español</button>'
      + '<button type="button" data-lang="en" aria-pressed="' + (lang === 'en') + '">English</button>'
      + '</div>';
  }

  function netPill() {
    const ui = t();
    let text = ui.onlineMissing;
    if (!online && packageReady) text = ui.offlineReady;
    else if (!online) text = ui.offlineMissing;
    else if (packageReady) text = ui.onlineReady;
    return '<p id="net" class="net">' + esc(text) + '</p>';
  }

  function topbar() {
    const ui = t();
    return '<header class="top"><div><a class="word" href="#/">' + esc(ui.brand) + '</a><p class="where">' + esc(ui.place) + '</p></div>'
      + langSwitch() + '</header>' + netPill();
  }

  function viewHome() {
    const ui = t();
    const chips = ui.chips.map((chip) => '<li>' + esc(chip) + '</li>').join('');
    const primary = packageReady
      ? '<a class="primary" href="#/recorrido">' + esc(ui.homeReadyCta) + '</a><a class="ghost" href="#/preparar">' + esc(ui.homeFactsCta) + '</a>'
      : '<a class="primary" href="#/preparar">' + esc(ui.homeCta) + '</a><a class="ghost" href="#/recorrido">' + esc(ui.seeTrail) + '</a>';
    return '<section class="home"><div class="home-top"><div>' + markSvg()
      + '<p class="eyebrow">' + esc(ui.brand) + '</p><p class="where">' + esc(ui.place) + '</p></div>'
      + langSwitch() + '</div><h1>' + esc(ui.homeTitle) + '</h1><p class="lede">' + esc(ui.homeLede) + '</p>'
      + '<ul class="chips">' + chips + '</ul>' + netPill()
      + '<div class="actions">' + primary + '</div><p class="fine">' + esc(ui.prototypeNote) + '</p></section>';
  }

  function fact(label, value) {
    return '<li><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></li>';
  }

  function viewPreparar() {
    const ui = t();
    const c = copy.contact;
    const download = packageReady
      ? '<p class="done">' + esc(ui.downloadDone) + '</p><div class="actions"><a class="primary" href="#/recorrido">' + esc(ui.downloadNext) + '</a><button type="button" class="ghost" data-download>' + esc(ui.downloadAgain) + '</button></div>'
      : '<h2>' + esc(ui.downloadTitle) + '</h2><p>' + esc(ui.downloadBody) + '</p><div class="actions"><button type="button" class="primary" data-download>' + esc(ui.downloadCta) + '</button></div>';
    return '<section class="screen">' + topbar()
      + '<h1>' + esc(ui.prepararTitle) + '</h1><p>' + esc(ui.prepararIntro) + '</p>'
      + '<ul class="facts">'
      + fact(ui.factOpenLabel, ui.factOpen)
      + fact(ui.factLastLabel, ui.factLast)
      + fact(ui.factTimeLabel, ui.factTime)
      + fact(ui.factBringLabel, ui.factBring)
      + fact(ui.factStickLabel, ui.factStick)
      + '</ul><p class="note">' + esc(ui.trailNote) + '</p>'
      + '<section class="card"><h2>' + esc(ui.priceTitle) + '</h2><p>' + esc(ui.priceBody) + '</p><p class="phone">' + esc(c.phoneDisplay) + '</p>'
      + '<div class="actions"><a class="ghost" href="' + esc(c.whatsapp) + '" target="_blank" rel="noopener">' + esc(ui.askPrice) + '</a>'
      + '<a class="ghost" href="' + esc(c.tel) + '">' + esc(ui.call) + '</a></div><p class="fine-ink">' + esc(ui.reserveNote) + '</p></section>'
      + '<section class="card">' + download
      + '<div class="bar" id="dl-bar" hidden><span id="dl-fill"></span></div><p id="dl-status" class="status" role="status"></p></section>'
      + '<p class="fine-ink">' + esc(ui.prototypeNote) + '</p></section>';
  }

  function viewRecorrido() {
    const ui = t();
    const list = stops();
    const heardN = list.filter((stop) => heard[stop.id]).length;
    const items = list.map((stop, index) => {
      const text = stop[lang];
      const tag = heard[stop.id] ? '<span class="tag">' + esc(ui.heard) + '</span>' : '';
      return '<li class="' + (heard[stop.id] ? 'is-heard' : '') + '"><span class="n">' + (index + 1) + '</span>'
        + '<a href="#/parada/' + encodeURIComponent(stop.id) + '"><span class="kicker">' + esc(text.kicker) + '</span>'
        + '<span class="stop-name">' + esc(text.title) + '</span>' + tag + '</a></li>';
    }).join('');
    const warn = packageReady
      ? ''
      : '<p class="note">' + esc(ui.needPackage) + ' <a href="#/preparar">' + esc(ui.goDownload) + '</a></p>';
    return '<section class="screen">' + topbar() + '<h1>' + esc(ui.trailTitle) + '</h1>'
      + '<p>' + esc(ui.trailIntro) + '</p><p class="status">' + esc(fill(ui.heardCount, { n: heardN, total: list.length })) + '</p>'
      + warn + '<ol class="trail">' + items + '</ol><p>' + esc(ui.trailSample) + '</p>'
      + '<a class="ghost" href="#/codigos">' + esc(ui.codesLink) + '</a></section>';
  }

  function viewParada(current) {
    const ui = t();
    const list = stops();
    const index = list.findIndex((stop) => stop.id === current.id);
    if (index < 0) {
      return '<section class="screen">' + topbar() + '<h1>' + esc(ui.missingStop) + '</h1>'
        + '<a class="primary" href="#/recorrido">' + esc(ui.backTrail) + '</a></section>';
    }
    const stop = list[index];
    const text = stop[lang];
    const prev = list[index - 1];
    const next = list[index + 1];
    const pager = (prev ? '<a class="ghost" href="#/parada/' + encodeURIComponent(prev.id) + '">' + esc(ui.prev) + ' · ' + esc(prev[lang].title) + '</a>' : '')
      + (next ? '<a class="ghost" data-next href="#/parada/' + encodeURIComponent(next.id) + '">' + esc(ui.next) + ' · ' + esc(next[lang].title) + '</a>' : '');
    return '<section class="screen"><a class="back" href="#/recorrido">' + esc(ui.backTrail) + '</a>' + topbar()
      + '<p class="kicker">' + esc(fill(ui.stopMeta, { n: index + 1, total: list.length })) + '</p>'
      + '<h1>' + esc(text.title) + '</h1><p class="badge">' + esc(ui.sampleBadge) + '</p>'
      + '<div class="player"><button type="button" class="play" id="play" data-play aria-pressed="false"><span id="play-label">' + esc(ui.listen) + '</span></button>'
      + '<p class="time"><span id="time">0:00</span> / <span id="dur">0:00</span></p><div class="bar"><span id="fill"></span></div>'
      + '<p id="audio-error" class="error" hidden>' + esc(ui.audioError) + '</p></div>'
      + '<section class="transcript"><h2>' + esc(ui.transcriptLabel) + '</h2><p>' + esc(text.transcript) + '</p></section>'
      + '<div class="pager">' + pager + '</div>'
      + '<audio id="audio" data-id="' + esc(stop.id) + '" preload="none" playsinline src="./audio/' + lang + '/' + stop.id + '.wav"></audio></section>';
  }

  function viewCodigos() {
    const ui = t();
    return '<section class="screen"><div class="no-print">' + topbar() + '</div>'
      + '<h1>' + esc(ui.codesTitle) + '</h1><p class="no-print">' + esc(ui.codesBody) + '</p>'
      + '<div class="actions no-print"><button type="button" class="ghost" data-print>' + esc(ui.print) + '</button>'
      + '<a class="ghost" href="#/recorrido">' + esc(ui.backTrail) + '</a></div>'
      + '<div id="qr-grid" class="qr-grid"><p>' + esc(ui.qrPending) + '</p></div></section>';
  }

  function render() {
    if (lockRender || !copy) return;
    online = navigator.onLine;
    const current = route();
    document.documentElement.lang = lang;
    document.documentElement.dataset.screen = current.name;
    const ui = t();
    let pageTitle = ui.homeTitle;
    if (current.name === 'preparar') pageTitle = ui.prepararTitle;
    if (current.name === 'recorrido') pageTitle = ui.trailTitle;
    if (current.name === 'codigos') pageTitle = ui.codesTitle;
    if (current.name === 'parada') {
      const stop = stops().find((item) => item.id === current.id);
      pageTitle = stop ? stop[lang].title : ui.missingStop;
    }
    document.title = pageTitle + ' · ' + ui.brand;
    const views = { home: viewHome, preparar: viewPreparar, recorrido: viewRecorrido, parada: viewParada, codigos: viewCodigos };
    app.innerHTML = views[current.name](current);
    if (current.name === 'parada') bindPlayer();
    if (current.name === 'codigos') mountQr();
  }

  function showAudioError() {
    const error = document.getElementById('audio-error');
    if (error) error.hidden = false;
  }

  function bindPlayer() {
    const audio = document.getElementById('audio');
    const button = document.getElementById('play');
    if (!audio || !button) return;
    const id = audio.dataset.id;
    const stop = stops().find((item) => item.id === id);
    if (stop && 'mediaSession' in navigator) {
      const artwork = new URL('./icons/icon-192.png', location.href).toString();
      navigator.mediaSession.metadata = new MediaMetadata({
        title: stop[lang].title,
        artist: t().brand,
        album: t().homeTitle,
        artwork: [{ src: artwork, sizes: '192x192', type: 'image/png' }]
      });
    }
    audio.addEventListener('loadedmetadata', () => {
      const dur = document.getElementById('dur');
      if (dur) dur.textContent = fmt(audio.duration);
    });
    audio.addEventListener('timeupdate', () => {
      const time = document.getElementById('time');
      const bar = document.getElementById('fill');
      if (time) time.textContent = fmt(audio.currentTime);
      if (bar && audio.duration) bar.style.width = ((audio.currentTime / audio.duration) * 100) + '%';
    });
    audio.addEventListener('ended', () => {
      heard[id] = true;
      localStorage.setItem('companera-heard', JSON.stringify(heard));
      const label = document.getElementById('play-label');
      if (label) label.textContent = t().listen;
      button.setAttribute('aria-pressed', 'false');
      const next = document.querySelector('[data-next]');
      if (next) next.classList.add('is-primary');
    });
    audio.addEventListener('error', showAudioError);
  }

  function toggleAudio() {
    const audio = document.getElementById('audio');
    const button = document.getElementById('play');
    const label = document.getElementById('play-label');
    if (!audio || !button) return;
    if (audio.paused) {
      audio.play().then(() => {
        if (label) label.textContent = t().pause;
        button.setAttribute('aria-pressed', 'true');
      }).catch(showAudioError);
    } else {
      audio.pause();
      if (label) label.textContent = t().listen;
      button.setAttribute('aria-pressed', 'false');
    }
  }

  function ensureSw() {
    if (!('serviceWorker' in navigator)) return Promise.reject(new Error('sw'));
    if (!swReady) {
      swReady = navigator.serviceWorker.register('./sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => waitForControl())
        .catch((error) => {
          swReady = null;
          throw error;
        });
    }
    return swReady;
  }

  function waitForControl() {
    if (navigator.serviceWorker.controller) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, 2000);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
    });
  }

  async function detectPackage() {
    if (!('caches' in window)) return false;
    try {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(new URL('./audio/es/recepcion.wav', location.href).toString());
      return Boolean(hit);
    } catch (error) {
      return false;
    }
  }

  async function startDownload(button) {
    if (!button || button.dataset.busy === '1') return;
    button.dataset.busy = '1';
    button.disabled = true;
    lockRender = true;
    const ui = t();
    const bar = document.getElementById('dl-bar');
    const fillBar = document.getElementById('dl-fill');
    const status = document.getElementById('dl-status');
    if (bar) bar.hidden = false;
    try {
      if (!('caches' in window)) throw new Error('cache');
      await ensureSw();
      const cache = await caches.open(CACHE);
      const files = assetList();
      for (let i = 0; i < files.length; i += 1) {
        if (status) status.textContent = fill(ui.downloadWorking, { n: i + 1, total: files.length });
        if (fillBar) fillBar.style.width = Math.round((i / files.length) * 100) + '%';
        const response = await fetch(files[i] + '?descarga=1', { cache: 'reload' });
        if (!response.ok) throw new Error(files[i]);
        await cache.put(new URL(files[i], location.href).toString(), response.clone());
      }
      if (fillBar) fillBar.style.width = '100%';
      packageReady = true;
    } catch (error) {
      lockRender = false;
      if (status) status.textContent = ui.downloadFail;
      button.disabled = false;
      button.dataset.busy = '0';
      return;
    }
    lockRender = false;
    render();
  }

  const scriptLoads = {};
  function loadScript(src) {
    if (window.qrcode) return Promise.resolve();
    if (scriptLoads[src]) return scriptLoads[src];
    scriptLoads[src] = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error(src));
      document.head.appendChild(el);
    });
    return scriptLoads[src];
  }

  async function mountQr() {
    const grid = document.getElementById('qr-grid');
    if (!grid) return;
    try {
      await loadScript('./js/qrcode.js');
      if (!document.getElementById('qr-grid') || !window.qrcode) throw new Error('qr');
      if (window.qrcode.stringToBytesFuncs) {
        window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
      }
      const ui = t();
      const base = location.href.split('#')[0];
      document.getElementById('qr-grid').innerHTML = stops().map((stop, index) => {
        const url = base + '#/parada/' + encodeURIComponent(stop.id);
        const qr = window.qrcode(0, 'M');
        qr.addData(url);
        qr.make();
        const svg = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true, title: stop[lang].title });
        return '<article class="qr-card"><p class="kicker">' + esc(fill(ui.stopMeta, { n: index + 1, total: stops().length })) + '</p>'
          + svg + '<h2>' + esc(stop[lang].title) + '</h2><p>' + esc(stop[lang].kicker) + '</p></article>';
      }).join('');
    } catch (error) {
      const gridNow = document.getElementById('qr-grid');
      if (gridNow) gridNow.innerHTML = '<p class="error">' + esc(t().qrFail) + '</p>';
    }
  }

  document.body.addEventListener('click', (event) => {
    const langButton = event.target.closest('[data-lang]');
    if (langButton) {
      lang = langButton.dataset.lang === 'en' ? 'en' : 'es';
      localStorage.setItem('companera-lang', lang);
      render();
      return;
    }
    if (event.target.closest('[data-play]')) {
      event.preventDefault();
      toggleAudio();
      return;
    }
    if (event.target.closest('[data-download]')) {
      event.preventDefault();
      startDownload(event.target.closest('[data-download]'));
      return;
    }
    if (event.target.closest('[data-print]')) {
      event.preventDefault();
      window.print();
    }
  });

  window.addEventListener('hashchange', render);
  window.addEventListener('online', () => { online = true; render(); });
  window.addEventListener('offline', () => { online = false; render(); });

  fetch('./content/copy.json')
    .then((response) => {
      if (!response.ok) throw new Error('copy');
      return response.json();
    })
    .then(async (data) => {
      copy = data;
      packageReady = await detectPackage();
      ensureSw().catch(() => {});
      render();
    })
    .catch(() => {
      app.innerHTML = '<section class="home"><h1>Compañera de sendero</h1><p class="lede">No se pudo abrir la aplicación. Ábrala desde la dirección de la recepción, no como archivo suelto.</p><p class="lede">The app could not open. Use the reception address, not the file itself.</p></section>';
    });
})();
