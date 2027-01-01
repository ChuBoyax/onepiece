/* Tidebound — playable slot demo, shown inside the preview dialog.

   Everything here is scripted. Each game walks through a fixed list of boards,
   so nothing is random, nothing is sent anywhere, and the demo credits are
   made up and reset on reload. */
(() => {
  'use strict';

  /* Script ---------------------------------------------------------------- */

  const SCATTER = 'chest';
  const SYMBOLS = ['ruby', 'fruit', 'coin', 'blades', 'dial', 'bottle', 'skull', 'pearl'];
  const LETTERS = {
    R: 'ruby', F: 'fruit', O: 'coin', B: 'blades', D: 'dial', T: 'bottle', S: 'skull', P: 'pearl', C: SCATTER,
  };

  // Rows are written left to right, top row first.
  const parse = (text) => text.split(' ').map((row) => [...row].map((letter) => LETTERS[letter]));

  // Shown when a game opens, before the first spin.
  const IDLE_BOARD = parse('RCFOB DTCSR FBPCD');

  const SPINS = [
    'RFOBD TSPRF OBDTS',
    'DTFSP OOOBR BRSFT', // three of a kind
    'SDRCT FPBOD RTSPB',
    'CRFOB DTCSR FBPCD', // three chests: free spins
    'PBTRS OFDPC SORDO',
    'FFFFT RDSOB TPOSR', // four of a kind
    'BSODR PTRFS DOBTP',
    'SSSPF DRTOB TTTRD', // two rows win
  ].map(parse);

  const FREE_SPINS = [
    'PPPDR SFTOB ORBSF', // three of a kind
    'TDSFO RBPTD BOFRP',
    'FTBRD SSSSB PODFT', // four of a kind
    'OBRPT DFSBR TPDOS',
    'RFRFS BTDPO DSBTF',
  ].map(parse);

  // Each row pays for three, four or five matching symbols from the left,
  // as a multiple of the bet.
  const HIGH = [1, 3, 10];
  const MIDDLE = [0.8, 2, 8];
  const LOW = [0.5, 1.5, 5];
  const PAYS = {
    ruby: HIGH, skull: HIGH, pearl: MIDDLE, coin: MIDDLE, dial: MIDDLE, fruit: LOW, blades: LOW, bottle: LOW,
  };

  const BETS = [10, 20, 50, 100];
  const START_CREDITS = 1000;
  const SCATTERS_NEEDED = 3;

  // Gives each game its own symbols for the same script. Chests never change.
  const reskin = (board, shift) => board.map((row) => row.map((symbol) => (
    symbol === SCATTER ? symbol : SYMBOLS[(SYMBOLS.indexOf(symbol) + shift) % SYMBOLS.length]
  )));

  function evaluate(board, bet) {
    const cells = []; // [row, reel] of every cell to highlight
    let win = 0;

    board.forEach((row, rowIndex) => {
      const pays = PAYS[row[0]];
      let run = 1;
      while (run < row.length && row[run] === row[0]) run += 1;
      if (!pays || run < 3) return;
      win += Math.round(pays[run - 3] * bet);
      for (let reel = 0; reel < run; reel += 1) cells.push([rowIndex, reel]);
    });

    const chests = board.flatMap((row, rowIndex) => row
      .map((symbol, reel) => (symbol === SCATTER ? [rowIndex, reel] : null))
      .filter(Boolean));
    const freeSpins = chests.length >= SCATTERS_NEEDED ? FREE_SPINS.length : 0;
    if (freeSpins) cells.push(...chests);

    return { win, freeSpins, cells };
  }

  /* Demo ------------------------------------------------------------------- */

  const format = (value) => value.toLocaleString('en-US');
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

  window.createSlotDemo = ({ assets, ui }) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sessions = new Map(); // one per game, so reopening a game resumes it

    let session = null;
    let credits = START_CREDITS;
    let bet = BETS[1];
    let busy = false;
    let symbolsReady = false;
    let pending = null; // result of the spin on screen, not paid out yet
    let bannerTimer = 0;
    let runId = 0; // changes when a game closes, which abandons a running spin

    /* Board */

    // One ready-made cell per symbol. Spins clone these instead of building
    // dozens of images from scratch.
    const cellFor = Object.fromEntries([...SYMBOLS, SCATTER].map((symbol) => {
      const cell = document.createElement('div');
      const img = new Image(220, 220);
      cell.className = symbol === SCATTER ? 'cell cell--scatter' : 'cell';
      img.alt = '';
      img.loading = 'lazy'; // waits for the first game to open, see loadSymbols
      img.decoding = 'sync'; // already decoded, so reels never flash empty cells
      img.src = `${assets}/symbols/${symbol}.webp`;
      cell.append(img);
      return [symbol, cell];
    }));
    const createCell = (symbol) => cellFor[symbol].cloneNode(true);

    // The reels show a placeholder and cannot spin until the symbols are here.
    let symbolsRequested = false;
    async function loadSymbols() {
      if (symbolsRequested) return;
      symbolsRequested = true;
      ui.board.classList.add('is-loading');
      await Promise.allSettled(Object.values(cellFor).map(({ firstChild: img }) => {
        img.loading = 'eager';
        return img.decode();
      }));
      symbolsReady = true;
      ui.board.classList.remove('is-loading');
      renderControls();
    }

    const reels = IDLE_BOARD[0].map(() => {
      const reel = document.createElement('div');
      const strip = document.createElement('div');
      reel.className = 'reel';
      strip.className = 'reel__strip';
      reel.append(strip);
      return { reel, strip };
    });
    ui.board.replaceChildren(...reels.map(({ reel }) => reel));

    const column = (board, index) => board.map((row) => row[index]);

    function describe(board) {
      const rows = board.map((row, index) => `row ${index + 1}: ${row.join(', ')}`);
      ui.board.setAttribute('aria-label', `Reels, ${rows.join('; ')}`);
    }

    function draw(board) {
      reels.forEach(({ strip }, index) => strip.replaceChildren(...column(board, index).map(createCell)));
      describe(board);
    }

    // The new symbols sit at the top of the strip with filler and the old
    // symbols below them. The strip starts shifted up to show the old symbols
    // and slides down, so one transform per reel does all the work.
    function rollReel({ strip }, index, from, to, gap) {
      const fillers = Array.from({ length: 6 + index * 3 }, (_, n) => SYMBOLS[(index * 5 + n * 3) % SYMBOLS.length]);
      const tail = document.createElement('div');
      const screens = fillers.length / 3 + 1;

      tail.className = 'reel__tail';
      tail.append(...[...fillers, ...column(from, index)].map(createCell));
      strip.replaceChildren(...column(to, index).map(createCell), tail);

      return strip.animate(
        [{ transform: `translateY(calc(${-100 * screens}% - ${gap * screens}px))` }, { transform: 'translateY(0)' }],
        { duration: 700 + index * 190, easing: 'cubic-bezier(.25, .6, .3, 1)' },
      ).finished.then(() => tail, () => tail);
    }

    async function roll(from, to) {
      if (reducedMotion.matches) {
        draw(to);
        await wait(250);
        return;
      }
      // Read once, before the strips change, so the browser lays out only once.
      const gap = parseFloat(getComputedStyle(ui.board).columnGap) || 0;
      const tails = await Promise.all(reels.map((reel, index) => rollReel(reel, index, from, to, gap)));
      tails.forEach((tail) => tail.remove());
      describe(to);
    }

    /* Result */

    function clearResult() {
      ui.board.classList.remove('has-win');
      ui.board.querySelectorAll('.is-win').forEach((cell) => cell.classList.remove('is-win'));
      ui.banner.hidden = true;
      ui.win.textContent = '0';
    }

    function highlight(cells) {
      if (!cells.length) return;
      ui.board.classList.add('has-win');
      cells.forEach(([row, reel]) => reels[reel].strip.children[row].classList.add('is-win'));
    }

    function announce(text, { banner = false } = {}) {
      ui.status.textContent = text;
      clearTimeout(bannerTimer);
      ui.banner.hidden = true;
      if (!banner) return;
      void ui.banner.offsetWidth; // replays the entrance if it was already showing
      ui.banner.textContent = text;
      ui.banner.hidden = false;
      // Steps aside so it never keeps covering a winning row.
      bannerTimer = setTimeout(() => { ui.banner.hidden = true; }, 1300);
    }

    function payOut() {
      if (!pending) return;
      credits += pending.win;
      session.freeSpins += pending.freeSpins;
      pending = null;
    }

    function renderControls() {
      const inFreeSpins = session.freeSpins > 0;
      const broke = !inFreeSpins && credits < bet;
      const lockBet = busy || inFreeSpins;

      ui.credits.textContent = format(credits);
      ui.freeSpins.textContent = session.freeSpins;
      ui.bet.textContent = bet;
      ui.spin.textContent = broke && !busy ? 'Refill' : 'Spin';
      // aria-disabled keeps keyboard focus on the button while the reels turn.
      ui.spin.setAttribute('aria-disabled', String(busy || !symbolsReady));
      ui.betDown.setAttribute('aria-disabled', String(lockBet || bet === BETS[0]));
      ui.betUp.setAttribute('aria-disabled', String(lockBet || bet === BETS.at(-1)));
    }

    /* Play */

    async function playRound(run) {
      const isFree = session.freeSpins > 0;
      const script = isFree ? FREE_SPINS : SPINS;
      const step = isFree ? session.freeStep : session.step;
      const from = session.board;
      const to = reskin(script[step % script.length], session.shift);

      if (isFree) {
        session.freeStep += 1;
        session.freeSpins -= 1;
      } else {
        session.step += 1;
        session.freeWin = 0;
        credits -= bet;
      }

      session.board = to;
      pending = evaluate(to, bet);
      const { win, freeSpins, cells } = pending;

      clearResult();
      renderControls();
      await roll(from, to);
      if (run !== runId) return;

      payOut();
      if (isFree) session.freeWin += win;
      highlight(cells);
      ui.win.textContent = format(win);
      renderControls();

      if (freeSpins) announce(`${freeSpins} free spins`, { banner: true });
      else announce(win ? `Win ${format(win)}` : 'No win', { banner: win > 0 });

      if (isFree || freeSpins) await wait(win || freeSpins ? 1500 : 600);
      if (run !== runId) return;

      if (isFree && session.freeSpins === 0) {
        ui.win.textContent = format(session.freeWin);
        announce(`Free spins won ${format(session.freeWin)}`, { banner: true });
      }
    }

    async function play() {
      if (busy || !symbolsReady) return;

      if (!session.freeSpins && credits < bet) {
        credits = START_CREDITS;
        clearResult();
        renderControls();
        announce(`Demo credits refilled to ${format(credits)}`);
        return;
      }

      busy = true;
      const run = runId;
      // Free spins play themselves, one after another.
      do {
        await playRound(run);
        if (run !== runId) return;
      } while (session.freeSpins > 0);
      busy = false;
      renderControls();
    }

    function changeBet(direction) {
      if (busy || session.freeSpins) return;
      const next = BETS[BETS.indexOf(bet) + direction];
      if (!next) return;
      bet = next;
      renderControls();
    }

    ui.spin.addEventListener('click', play);
    ui.betDown.addEventListener('click', () => changeBet(-1));
    ui.betUp.addEventListener('click', () => changeBet(1));

    draw(IDLE_BOARD);

    return {
      open(id, index) {
        if (!sessions.has(id)) {
          sessions.set(id, {
            board: IDLE_BOARD,
            // Games start at different points of the script.
            step: (index * 3 + Math.floor(index / SYMBOLS.length)) % SPINS.length,
            shift: index % SYMBOLS.length,
            freeStep: 0,
            freeSpins: 0,
            freeWin: 0,
          });
        }
        session = sessions.get(id);
        loadSymbols();
        clearResult();
        draw(session.board);
        renderControls();
        ui.status.textContent = '';
      },

      // Closing mid-spin still pays the result that was on its way.
      close() {
        runId += 1;
        busy = false;
        if (session) payOut();
        reels.forEach(({ strip }) => strip.getAnimations().forEach((animation) => animation.cancel()));
      },
    };
  };
})();
