/* Tidebound — Scatter Arcade
   Visual prototype. All state lives in memory and resets on reload.
   Nothing here makes a network request or stores data. The slot demo inside
   the preview dialog lives in game.js, which loads when a game is opened. */
(() => {
  'use strict';

  /* Data ------------------------------------------------------------------ */

  // Compressed copies, sized for how large each image is shown. The full-size
  // originals stay in tidebound-assets.
  const ASSETS = 'assets';

  // Two widths per banner scene: phones take the smaller file.
  const scene = (name) => ({
    art: `${ASSETS}/featured/${name}-1152.webp`,
    srcset: `${ASSETS}/featured/${name}-1152.webp 1152w, ${ASSETS}/featured/${name}-1536.webp 1536w`,
    titleArt: `${ASSETS}/featured/${name}-title.webp`,
  });
  const SCENE_SIZES = '(max-width: 760px) 384px, 92vw';
  const DEMO_NAME = 'YaxDev';

  // `accent` is sampled from each cover. `focusY` frames the face in the short
  // artwork strip that phones show above the reels.
  const POSTERS = [
    { id: 'blazing-raid', title: 'Blazing Raid', badge: 'hot', accent: '#FF6A2B', focusY: '8%' },
    { id: 'siren-gold', title: 'Siren Gold', accent: '#35CFE0', focusY: '8%' },
    { id: 'skull-fortune', title: 'Skull Fortune', badge: 'new', accent: '#B45CFF', focusY: '10%' },
    { id: 'tempest-blade', title: 'Tempest Blade', accent: '#4F9BFF', focusY: '12%' },
    { id: 'sun-vault', title: 'Sun Vault', badge: 'hot', accent: '#FFAE2E', focusY: '6%' },
    { id: 'jade-fury', title: 'Jade Fury', accent: '#35DB63', focusY: '14%' },
    { id: 'pink-powder', title: 'Pink Powder', badge: 'new', accent: '#FF6FAE', focusY: '4%' },
    { id: 'kraken-rush', title: 'Kraken Rush', accent: '#FF4A55', focusY: '4%' },
    { id: 'storm-beard', title: 'Storm Beard', badge: 'hot', accent: '#8B6BFF', focusY: '6%' },
    { id: 'ruby-heist', title: 'Ruby Heist', accent: '#FF2E55', focusY: '4%' },
    { id: 'shark-bay', title: 'Shark Bay', badge: 'new', accent: '#3BA7F5', focusY: '8%' },
    { id: 'ghost-ship', title: 'Ghost Ship', accent: '#4FF0C0', focusY: '20%' },
  ].map((game) => ({ ...game, art: `${ASSETS}/posters/${game.id}.webp` }));

  // Featured games have no poster file. `sceneX` centres the character when the
  // wide banner is cropped to a 3:4 cover.
  const FEATURED = [
    {
      id: 'captains-bounty', title: 'Captain’s Bounty', accent: '#FF4B4F', sceneX: '74%',
      ...scene('bounty'),
    },
    {
      id: 'golden-compass', title: 'Golden Compass', accent: '#2FC6DA', sceneX: '72%',
      ...scene('compass'),
    },
  ];

  const ALL_GAMES = [...FEATURED, ...POSTERS];
  const GAME_BY_ID = new Map(ALL_GAMES.map((game) => [game.id, game]));

  // The library shows game covers. Every other view is a page in index.html.
  const HEADINGS = { lobby: 'Scatter games', favorites: 'Favorites', recent: 'Recent' };
  const PAGES = ['promotion', 'earn', 'deposit', 'member', 'inbox'];

  // Views without a menu item of their own light up the one they belong to.
  const PARENT_TAB = { favorites: 'member', recent: 'member' };

  /* State and elements ---------------------------------------------------- */

  const state = {
    view: 'lobby',
    filter: 'all',
    query: '',
    slide: 0,
    previewId: null,
    user: null,
    checkedIn: false,
    inboxRead: false,
    favorites: new Set(),
    recent: [],
  };

  const byId = (id) => document.getElementById(id);

  const ui = {
    header: byId('site-header'),
    tabs: [...document.querySelectorAll('[data-view]')],
    searchForm: byId('search'),
    searchInput: byId('search-input'),
    searchClear: byId('search-clear'),
    searchToggle: byId('search-toggle'),
    account: byId('account-open'),
    accountLabel: byId('account-label'),
    mail: byId('mail-open'),
    refresh: byId('wallet-refresh'),
    hero: byId('hero'),
    track: byId('hero-track'),
    slides: [...document.querySelectorAll('.slide')],
    dots: [...document.querySelectorAll('[data-slide]')],
    library: byId('library'),
    heading: byId('library-title'),
    filters: byId('filters'),
    pills: [...document.querySelectorAll('[data-filter]')],
    grid: byId('grid'),
    empty: byId('empty'),
    emptyArt: byId('empty-art'),
    emptyTitle: byId('empty-title'),
    emptyText: byId('empty-text'),
    emptyAction: byId('empty-action'),
    status: byId('status'),
    pages: PAGES.map((name) => [name, byId(`page-${name}`)]),
    checkIn: byId('check-in'),
    memberName: byId('member-name'),
    memberLogin: byId('member-login'),
    cardTemplate: byId('card-template'),
    preview: byId('preview-dialog'),
    previewTitle: byId('preview-title'),
    previewHeart: byId('preview-heart'),
    previewCover: byId('preview-cover'),
    previewBlur: byId('preview-blur'),
    login: byId('login-dialog'),
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Covers and cards ------------------------------------------------------ */

  function createImage(className, src, width, height, { alt = '', lazy = false, srcset } = {}) {
    const img = new Image(width, height);
    img.className = className;
    img.alt = alt;
    img.decoding = 'async';
    img.draggable = false;
    if (lazy) img.loading = 'lazy'; // has to be set before the source
    if (srcset) {
      img.sizes = SCENE_SIZES;
      img.srcset = srcset;
    }
    img.src = src;
    return img;
  }

  // Keeps the placeholder up until every image in the box is ready, then lets
  // them fade in. A box can be refilled meanwhile, so only its current images
  // may take the placeholder away.
  async function revealWhenReady(box) {
    const images = [...box.querySelectorAll('img')];
    if (images.every((img) => img.complete && img.naturalWidth)) {
      box.classList.remove('is-loading');
      return;
    }
    box.classList.add('is-loading');
    await Promise.allSettled(images.map((img) => img.decode()));
    if (box.contains(images[0])) box.classList.remove('is-loading');
  }

  function fillCover(container, game, alt = '') {
    const isScene = Boolean(game.titleArt);
    const art = isScene
      ? createImage('cover__art', game.art, 1152, 382, { alt, srcset: game.srcset })
      : createImage('cover__art', game.art, 312, 416, { alt });

    container.style.setProperty('--tint', game.accent);
    container.classList.toggle('cover--scene', isScene);
    container.replaceChildren(art);

    if (isScene) {
      art.style.objectPosition = container.closest('.preview') ? '' : `${game.sceneX} 50%`;
      container.append(createImage('cover__title', game.titleArt, 720, 302));
    }
    revealWhenReady(container);
  }

  // Covers download when they scroll into view. The browser's own lazy loading
  // starts more than a screen early, which here means the whole lobby at once.
  const coverWatcher = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      coverWatcher.unobserve(target);
      fillCover(target, GAME_BY_ID.get(target.dataset.cover));
    });
  });

  function fillCoverOnView(container, game) {
    container.dataset.cover = game.id;
    container.style.setProperty('--tint', game.accent);
    container.classList.add('is-loading');
    coverWatcher.observe(container);
  }

  function createCard(game) {
    const card = ui.cardTemplate.content.firstElementChild.cloneNode(true);
    const open = card.querySelector('.card__open');
    const heart = card.querySelector('.heart');
    const cover = card.querySelector('.cover');

    // The first two phone rows are always on screen, so they skip the wait.
    if (POSTERS.slice(0, 6).includes(game)) fillCover(cover, game);
    else fillCoverOnView(cover, game);

    open.dataset.preview = game.id;
    open.setAttribute('aria-label', `Preview ${game.title}${game.badge ? `, ${game.badge}` : ''}`);

    if (game.badge) {
      const ribbon = card.querySelector('.ribbon');
      ribbon.hidden = false;
      ribbon.textContent = game.badge;
      ribbon.classList.add(`ribbon--${game.badge}`);
    }

    const name = card.querySelector('.card__name');
    name.textContent = game.title;
    name.dataset.preview = game.id; // tapping the name opens the preview too

    heart.dataset.favorite = game.id;
    heart.setAttribute('aria-label', `Favorite ${game.title}`);
    return card;
  }

  // Cards are created once and moved around, so artwork never reloads.
  const cards = new Map(ALL_GAMES.map((game) => [game.id, createCard(game)]));

  /* Slot demo ------------------------------------------------------------- */

  const slotUi = {
    board: byId('reels'),
    banner: byId('reels-banner'),
    credits: byId('play-credits'),
    win: byId('play-win'),
    freeSpins: byId('play-free'),
    bet: byId('play-bet'),
    betDown: byId('bet-down'),
    betUp: byId('bet-up'),
    spin: byId('spin'),
    status: byId('play-status'),
  };
  const slotNote = byId('spin-note');
  const SLOT_NOTE = slotNote.textContent;

  let slot = null; // shared by every game, set once game.js has run
  let slotRequest = null;

  // The slot demo is a script of its own, so the lobby does not wait for it.
  function loadSlot() {
    slotRequest ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'game.js';
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        slotRequest = null; // the next try starts over
        reject(new Error('game.js did not load'));
      };
      document.head.append(script);
    }).then(() => { slot = window.createSlotDemo({ assets: ASSETS, ui: slotUi }); });
    return slotRequest;
  }

  // index.html already holds the loading state; this also restores it on Retry.
  function showSlotState(failed) {
    slotUi.board.classList.toggle('is-loading', !failed);
    slotUi.spin.setAttribute('aria-disabled', String(!failed));
    slotUi.spin.textContent = failed ? 'Retry' : 'Spin';
    slotNote.textContent = failed ? 'The game did not load. Check your connection.' : SLOT_NOTE;
    slotUi.status.textContent = failed ? slotNote.textContent : '';
  }

  async function openSlot(game) {
    if (!slot) {
      showSlotState(false);
      try {
        await loadSlot();
      } catch {
        showSlotState(true);
        return;
      }
      // The player may have closed the preview or moved on to another game.
      if (!ui.preview.open || state.previewId !== game.id) return;
    }
    slot.open(game.id, ALL_GAMES.indexOf(game));
  }

  slotUi.spin.addEventListener('click', () => {
    if (!slotRequest) openSlot(GAME_BY_ID.get(state.previewId)); // only after a failed load
  });

  /* Carousel images ------------------------------------------------------- */

  // The banners after the first download once someone reaches for the carousel.
  // Their images start hidden, because browsers fetch a lazy image that is only
  // one slide away.
  function loadSlides() {
    ui.slides.slice(1).forEach((slide) => {
      slide.querySelectorAll('img').forEach((img) => {
        img.hidden = false;
        img.loading = 'eager';
      });
      revealWhenReady(slide);
    });
  }

  /* Library --------------------------------------------------------------- */

  const normalize = (text) => text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .trim();

  function matchesQuery(game, query) {
    const title = normalize(game.title);
    return normalize(query).split(/\s+/).every((word) => title.includes(word));
  }

  function visibleGames() {
    if (state.view === 'favorites') return [...state.favorites].map((id) => GAME_BY_ID.get(id));
    if (state.view === 'recent') return state.recent.map((id) => GAME_BY_ID.get(id));

    // Featured games live in the banner, so they join the grid only in search.
    return (state.query ? ALL_GAMES : POSTERS)
      .filter((game) => state.filter === 'all' || game.badge === state.filter)
      .filter((game) => !state.query || matchesQuery(game, state.query));
  }

  function emptyState() {
    if (state.view === 'favorites') {
      return { art: 'pearl', title: 'No favorites yet', text: 'Tap the heart on any cover to keep it here.', action: 'Browse games', run: browseGames };
    }
    if (state.view === 'recent') {
      return { art: 'dial', title: 'Nothing opened yet', text: 'Games you preview will show up here.', action: 'Browse games', run: browseGames };
    }
    if (state.filter !== 'all' && ALL_GAMES.some((game) => matchesQuery(game, state.query))) {
      return { art: 'skull', title: 'No match in this filter', text: `“${state.query}” is under All games.`, action: 'Show all games', run: () => setFilter('all') };
    }
    return { art: 'skull', title: 'No games found', text: `Nothing matches “${state.query}”.`, action: 'Clear search', run: clearSearch };
  }

  function fadeIn(element) {
    if (reducedMotion.matches) return;
    element.animate(
      [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 180, easing: 'ease-out' },
    );
  }

  function setText(id, value) {
    byId(id).textContent = value;
  }

  // Account details and counters shown in the header and on the menu pages.
  function renderAccount() {
    const previews = Math.min(state.recent.length, 3);
    const favorites = Math.min(state.favorites.size, 3);

    ui.accountLabel.textContent = state.user ?? 'Log in';
    ui.memberName.textContent = state.user ?? 'Guest';
    ui.memberLogin.textContent = state.user ? 'Log out' : 'Log in';
    ui.mail.classList.toggle('is-read', state.inboxRead);
    ui.mail.setAttribute('aria-label', state.inboxRead ? 'Messages' : 'Messages, 1 unread');

    setText('count-favorites', state.favorites.size);
    setText('count-recent', state.recent.length);
    setText('count-inbox', state.inboxRead ? 0 : 1);
    setText('task-previews', previews);
    setText('task-favorites', favorites);
    byId('meter-previews').value = previews;
    byId('meter-favorites').value = favorites;
    ui.checkIn.disabled = state.checkedIn;
    ui.checkIn.textContent = state.checkedIn ? 'Checked in' : 'Check in';
  }

  function render({ animate = false } = {}) {
    const currentTab = PARENT_TAB[state.view] ?? state.view;
    const onPage = PAGES.includes(state.view);

    ui.tabs.forEach((tab) => {
      if (tab.dataset.view === currentTab) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    ui.pages.forEach(([name, page]) => {
      page.hidden = name !== state.view;
      if (animate && !page.hidden) fadeIn(page);
    });
    ui.library.hidden = onPage;
    renderAccount();

    if (onPage) {
      ui.hero.hidden = true;
      ui.status.textContent = '';
    } else {
      renderLibrary(animate);
    }
  }

  function renderLibrary(animate) {
    const games = visibleGames();
    const inLobby = state.view === 'lobby';

    ui.pills.forEach((pill) => pill.setAttribute('aria-pressed', String(pill.dataset.filter === state.filter)));

    ui.hero.hidden = !inLobby || Boolean(state.query);
    ui.filters.hidden = !inLobby;
    ui.heading.textContent = HEADINGS[state.view];
    ui.searchClear.hidden = !ui.searchInput.value;

    ui.grid.replaceChildren(...games.map((game) => cards.get(game.id)));
    ui.grid.hidden = games.length === 0;
    ui.empty.hidden = games.length > 0;

    if (games.length === 0) {
      const empty = emptyState();
      ui.emptyArt.src = `${ASSETS}/symbols/${empty.art}.webp`;
      ui.emptyTitle.textContent = empty.title;
      ui.emptyText.textContent = empty.text;
      ui.emptyAction.textContent = empty.action;
      ui.emptyAction.onclick = empty.run;
    }

    ui.status.textContent = games.length === 1 ? '1 game' : `${games.length} games`;

    if (animate) fadeIn(games.length ? ui.grid : ui.empty);
  }

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'instant' });

  function setView(view) {
    state.view = view;
    if (view === 'inbox') state.inboxRead = true;
    state.query = '';
    ui.searchInput.value = '';
    toggleSearch(false);
    render({ animate: true });
    scrollToTop();
  }

  function setFilter(filter) {
    state.filter = filter;
    render({ animate: true });
  }

  function browseGames() {
    state.filter = 'all';
    setView('lobby');
    ui.heading.focus({ preventScroll: true });
  }

  /* Search ---------------------------------------------------------------- */

  function toggleSearch(open) {
    ui.header.classList.toggle('is-searching', open);
    ui.searchToggle.setAttribute('aria-expanded', String(open));
  }

  function applySearch() {
    const query = ui.searchInput.value.trim();
    const leavesTab = Boolean(query) && state.view !== 'lobby';

    // Search covers every game, so typing from any other view goes to the lobby.
    if (leavesTab) state.view = 'lobby';
    if (query !== state.query) scrollToTop();
    state.query = query;
    render({ animate: leavesTab });
  }

  function clearSearch() {
    ui.searchInput.value = '';
    applySearch();
    ui.searchInput.focus();
  }

  ui.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    ui.searchInput.blur();
  });
  ui.searchInput.addEventListener('input', applySearch);
  ui.searchClear.addEventListener('click', clearSearch);

  ui.searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (ui.searchInput.value) {
      clearSearch();
    } else if (ui.header.classList.contains('is-searching')) {
      toggleSearch(false);
      ui.searchToggle.focus();
    }
  });

  ui.searchToggle.addEventListener('click', () => {
    const open = !ui.header.classList.contains('is-searching');
    toggleSearch(open);
    if (open) {
      ui.searchInput.focus();
    } else if (ui.searchInput.value) {
      // Closing the field also clears it, so no filter is left on unseen.
      ui.searchInput.value = '';
      applySearch();
    }
  });

  /* Favorites ------------------------------------------------------------- */

  function syncHeart(button, id) {
    button.setAttribute('aria-pressed', String(state.favorites.has(id)));
  }

  function toggleFavorite(id, button) {
    const added = !state.favorites.has(id);
    const cardHeart = cards.get(id).querySelector('.heart');
    const position = [...state.favorites].indexOf(id);

    if (added) state.favorites.add(id);
    else state.favorites.delete(id);

    syncHeart(cardHeart, id);
    if (state.previewId === id) syncHeart(ui.previewHeart, id);

    button.classList.remove('is-popping');
    if (added) {
      void button.offsetWidth; // restarts the animation on quick repeat taps
      button.classList.add('is-popping');
    }

    renderAccount();

    if (state.view === 'favorites') {
      render();
      // The card just left the list. Hand focus to its neighbour.
      if (!added && button === cardHeart) {
        const hearts = ui.grid.querySelectorAll('.heart');
        (hearts[Math.min(position, hearts.length - 1)] ?? ui.emptyAction).focus();
      }
    }
  }

  ui.previewHeart.addEventListener('click', () => toggleFavorite(state.previewId, ui.previewHeart));

  /* Featured carousel ----------------------------------------------------- */

  function showSlide(index) {
    state.slide = (index + ui.slides.length) % ui.slides.length;
    ui.track.style.setProperty('--slide', state.slide);
    ui.slides.forEach((slide, i) => { slide.inert = i !== state.slide; });
    ui.dots.forEach((dot, i) => {
      if (i === state.slide) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  byId('hero-prev').addEventListener('click', () => showSlide(state.slide - 1));
  byId('hero-next').addEventListener('click', () => showSlide(state.slide + 1));
  ui.dots.forEach((dot) => dot.addEventListener('click', () => showSlide(Number(dot.dataset.slide))));

  function enableSwipe() {
    const START = 8; // px of travel before a touch counts as a swipe
    const COMMIT = 42; // px of travel needed to change slide
    let drag = null;

    ui.hero.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, dx: 0, active: false };
    });

    ui.hero.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      drag.dx = event.clientX - drag.x;

      if (!drag.active) {
        if (Math.abs(drag.dx) < START) return;
        drag.active = true;
        ui.hero.setPointerCapture(drag.id);
        ui.track.classList.add('is-dragging');
      }

      const atEdge = (drag.dx > 0 && state.slide === 0) || (drag.dx < 0 && state.slide === ui.slides.length - 1);
      ui.track.style.setProperty('--drag', `${atEdge ? drag.dx / 4 : drag.dx}px`);
    });

    const finish = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const { dx, active } = drag;
      drag = null;
      if (!active) return;

      ui.track.classList.remove('is-dragging');
      ui.track.style.setProperty('--drag', '0px');

      const target = state.slide + (dx < 0 ? 1 : -1);
      if (event.type === 'pointerup' && Math.abs(dx) > COMMIT && ui.slides[target]) showSlide(target);
    };

    ui.hero.addEventListener('pointerup', finish);
    ui.hero.addEventListener('pointercancel', finish);
  }

  /* Dialogs --------------------------------------------------------------- */

  // Opening a dialog adds one history entry, so the browser Back button closes
  // it. Closing any other way removes that entry again.

  const DIALOGS = { preview: ui.preview, login: ui.login };

  function lockPage(locked) {
    const root = document.documentElement;
    if (locked) root.style.setProperty('--scrollbar', `${window.innerWidth - root.clientWidth}px`);
    root.classList.toggle('is-locked', locked);
  }

  function fillPreview(game) {
    state.previewId = game.id;
    state.recent = [game.id, ...state.recent.filter((id) => id !== game.id)];

    ui.preview.style.setProperty('--accent', game.accent);
    ui.preview.style.setProperty('--focus-y', game.focusY ?? '8%');
    ui.preview.style.setProperty('--scene-x', game.sceneX ?? '50%');
    ui.previewTitle.textContent = game.title;
    ui.previewBlur.replaceChildren(createImage('', game.art, 312, 416, { lazy: true }));
    fillCover(ui.previewCover, game, `${game.title} cover art`);
    ui.previewHeart.setAttribute('aria-label', `Favorite ${game.title}`);
    ui.previewHeart.classList.remove('is-popping');
    syncHeart(ui.previewHeart, game.id);
    openSlot(game);
    if (state.view === 'recent') render();
    else renderAccount();
  }

  function showDialog({ dialog, game }) {
    if (dialog === 'preview') fillPreview(GAME_BY_ID.get(game));
    lockPage(true);
    DIALOGS[dialog].showModal();
    DIALOGS[dialog].scrollTop = 0;
  }

  function openDialog(entry) {
    history.pushState(entry, '');
    showDialog(entry);
  }

  Object.values(DIALOGS).forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      // The panel fills the dialog, so a click on the dialog itself is the backdrop.
      if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog === ui.preview) slot?.close();
      lockPage(false);
      if (history.state?.dialog) history.back();
    });
  });

  window.addEventListener('popstate', ({ state: entry }) => {
    Object.values(DIALOGS).forEach((dialog) => dialog.open && dialog.close());
    if (entry?.dialog) showDialog(entry); // browser Forward
  });

  /* Demo login ------------------------------------------------------------ */

  const openLogin = () => openDialog({ dialog: 'login' });

  function finishLogin(name) {
    state.user = name;
    ui.login.close();
    setView('lobby');
  }

  ui.account.addEventListener('click', () => (state.user ? setView('member') : openLogin()));
  byId('login-enter').addEventListener('click', () => finishLogin(DEMO_NAME));
  byId('login-guest').addEventListener('click', () => finishLogin(null));

  ui.memberLogin.addEventListener('click', () => {
    if (!state.user) {
      openLogin();
      return;
    }
    state.user = null;
    renderAccount();
  });

  /* Balance and tasks ----------------------------------------------------- */

  // The balance is fixed at zero. Refresh only turns its icon.
  ui.refresh.addEventListener('click', () => {
    ui.refresh.classList.remove('is-refreshing');
    void ui.refresh.offsetWidth; // restarts the animation on quick repeat taps
    ui.refresh.classList.add('is-refreshing');
    ui.status.textContent = 'Balance 0.00 pesos';
  });

  ui.checkIn.addEventListener('click', () => {
    state.checkedIn = true;
    renderAccount();
    ui.status.textContent = 'Checked in';
  });

  /* Start ----------------------------------------------------------------- */

  ui.tabs.forEach((tab) => tab.addEventListener('click', () => setView(tab.dataset.view)));
  ui.pills.forEach((pill) => pill.addEventListener('click', () => setFilter(pill.dataset.filter)));

  document.querySelectorAll('[data-go]').forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.go));
  });
  document.querySelectorAll('[data-show]').forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.show;
      setView('lobby');
    });
  });

  byId('lobby').addEventListener('click', (event) => {
    const opener = event.target.closest('[data-preview]');
    const heart = event.target.closest('[data-favorite]');
    if (opener) openDialog({ dialog: 'preview', game: opener.dataset.preview });
    else if (heart) toggleFavorite(heart.dataset.favorite, heart);
  });

  // Touching or pointing at a game fetches game.js a moment before the tap lands.
  byId('lobby').addEventListener('pointerover', (event) => {
    if (!slotRequest && event.target.closest('[data-preview]')) loadSlot().catch(() => {});
  });

  history.replaceState(null, ''); // a reload always starts in the lobby
  enableSwipe();
  render();
  ui.hero.addEventListener('pointerenter', loadSlides, { once: true });
  ui.hero.addEventListener('focusin', loadSlides, { once: true });
})();
