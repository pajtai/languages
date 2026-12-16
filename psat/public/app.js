(() => {
  const LEVELS = ['Foundational', 'Intermediate', 'Advanced'];
  const STORAGE_KEY = 'psat-flashcards-settings';
  const PROGRESS_KEY = 'psat-flashcards-progress';
  const SRS_KEY = 'psat-flashcards-srs';
  // The sides a word card can show on its front, in the order the back lists them.
  const SIDES = ['word', 'definition', 'synonym', 'antonym'];
  const SIDE_LABELS = { word: 'Word', definition: 'Definition', synonym: 'Synonym', antonym: 'Antonym' };
  const DEFAULT_FRONTS = ['word', 'definition', 'parts'];

  const card = document.getElementById('card');
  const front = card.querySelector('.front');
  const back = card.querySelector('.back');
  const nextBtn = document.getElementById('next');
  const gotBtn = document.getElementById('got');
  const repeatBtn = document.getElementById('repeat');
  const resetBtn = document.getElementById('reset');
  const prevBtn = document.getElementById('prev');
  const statusEl = document.getElementById('status');
  const frontsEl = document.getElementById('fronts');
  const levelsEl = document.getElementById('levels');
  const srsEl = document.getElementById('srs-mode');

  // Words and word parts together. A word has kind 'word'; a prefix, root or suffix has kind 'part'.
  let words = [];
  // One shuffled pass (spaced repetition off).
  let deck = [];
  let deckSize = 0;
  // Cards already shown this round, oldest first, for the Previous button: { word, prompt }.
  let history = [];
  let current = null;
  let currentPrompt = null;

  // Parses CSV with quoted fields ("a, b" and "" escapes).
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQuotes = false;
        else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  // Reads a CSV into objects keyed by its header names.
  async function loadCSV(file) {
    const res = await fetch(file);
    if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
    const rows = parseCSV(await res.text());
    const header = rows.shift();
    return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] || ''])));
  }

  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && s.fronts && s.fronts.length && s.levels && s.levels.length) return s;
    } catch (e) { /* ignore bad saved settings */ }
    return { fronts: DEFAULT_FRONTS, levels: ['Foundational'], srs: true };
  }

  function checkedValues(container) {
    return [...container.querySelectorAll('input:checked')].map((i) => i.value);
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      fronts: checkedValues(frontsEl),
      levels: checkedValues(levelsEl),
      srs: srsEl.checked,
    }));
  }

  // ---- Which side goes on the front ----

  // The checked sides this card can show: a word part only as "parts",
  // a word only on the sides it has (not every word has a synonym or antonym).
  function promptsFor(word) {
    const fronts = checkedValues(frontsEl);
    if (word.kind === 'part') return fronts.includes('parts') ? ['parts'] : [];
    return SIDES.filter((s) => fronts.includes(s) && word[s]);
  }

  function pickPrompt(word) {
    const options = promptsFor(word);
    return options[Math.floor(Math.random() * options.length)];
  }

  // Keeps a saved prompt if it is still allowed, else picks a new one.
  function promptOr(word, prompt) {
    return promptsFor(word).includes(prompt) ? prompt : pickPrompt(word);
  }

  // A card is in play if its level is selected and it can be shown with the checked sides.
  function inPlay(word, levels) {
    return levels.has(word.level) && promptsFor(word).length > 0;
  }

  // ---- Spaced repetition ----
  // Gaps are counted in cards, not time. "Repeat" brings a card back after MIN_GAP
  // other cards; each "Got it" doubles the card's gap (a new card starts at NEW_GAP).
  // A word is one card whichever side is shown first.
  const MIN_GAP = 5;
  const NEW_GAP = 20;

  // Saved state:
  //   count:   cards graded so far; the clock that gaps are measured on
  //   cards:   { key: [due, gap] } for each card graded at least once
  //   current, prompt: the card on screen, so a reload shows it again
  let srs = { count: 0, cards: {}, current: null, prompt: null };

  function loadSrs() {
    try {
      const s = JSON.parse(localStorage.getItem(SRS_KEY));
      if (s && typeof s.count === 'number' && s.cards) srs = { ...srs, ...s };
    } catch (e) { /* ignore bad saved progress */ }
  }

  function saveSrs() {
    srs.current = current ? current.key : null;
    srs.prompt = currentPrompt;
    localStorage.setItem(SRS_KEY, JSON.stringify(srs));
  }

  // The cards in play, by key.
  function pool() {
    const levels = new Set(checkedValues(levelsEl));
    const m = new Map();
    for (const w of words) if (inPlay(w, levels)) m.set(w.key, w);
    return m;
  }

  // Next card: the most overdue card, else a random new card,
  // else (all seen, none due) the card due soonest.
  function pickCard(cards, skipKey) {
    let soonest = null;
    const fresh = [];
    for (const w of cards.values()) {
      if (w.key === skipKey) continue;
      const s = srs.cards[w.key];
      if (!s) fresh.push(w);
      else if (!soonest || s[0] < srs.cards[soonest.key][0]) soonest = w;
    }
    if (soonest && srs.cards[soonest.key][0] <= srs.count) return soonest;
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
    return soonest || cards.get(skipKey) || null;
  }

  function showCard(word, prompt) {
    current = word;
    if (word) renderCard(promptOr(word, prompt));
    else showEmpty();
    saveSrs();
  }

  function nextCard() {
    showCard(pickCard(pool(), current && current.key));
  }

  function grade(gotIt) {
    if (!current) return;
    const before = srs.cards[current.key] || null;
    const gap = gotIt ? (before ? before[1] * 2 : NEW_GAP) : MIN_GAP;
    // Graded as card number `count`; due once `gap` more cards have been graded.
    srs.cards[current.key] = [srs.count + gap + 1, gap];
    srs.count++;
    nextCard();
  }

  // Forgets the cards in play, so they come back as new cards.
  function resetSelected() {
    for (const k of pool().keys()) delete srs.cards[k];
    current = null;
    nextCard();
  }

  // After a settings change, keeps the current card if it is still in play.
  function srsSelectionChanged() {
    if (current && pool().has(current.key)) {
      renderCard(promptOr(current, currentPrompt));
      saveSrs();
    } else nextCard();
  }

  function srsResume() {
    const saved = srs.current && pool().get(srs.current);
    if (saved) showCard(saved, srs.prompt);
    else nextCard();
  }

  function srsStatus() {
    let seen = 0;
    let due = 0;
    const cards = pool();
    for (const k of cards.keys()) {
      const s = srs.cards[k];
      if (s) { seen++; if (s[0] <= srs.count) due++; }
    }
    const tag = current && srs.cards[current.key] ? 'Review' : 'New card';
    statusEl.textContent = `${tag} · ${seen} of ${cards.size} cards seen · ${due} due`;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Builds a shuffled deck so no card repeats until every card in play has been shown.
  function buildDeck() {
    deck = shuffle([...pool().values()]);
    deckSize = deck.length;
    history = [];
    current = null;
  }

  // Progress is stored per combination of levels and front sides, because both decide
  // which cards are in the deck. Switching and back resumes the round.
  function comboKey() {
    return `${checkedValues(levelsEl).join(',')}|${checkedValues(frontsEl).join(',')}`;
  }

  function readProgress() {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveProgress() {
    if (!current) return;
    const all = readProgress();
    all[comboKey()] = {
      size: deckSize,
      remaining: deck.map((w) => w.id),
      current: current.id,
      prompt: currentPrompt,
      history: history.map((h) => ({ id: h.word.id, prompt: h.prompt })),
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  }

  function clearProgress() {
    const all = readProgress();
    delete all[comboKey()];
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  }

  // Restores the saved round for the current settings; returns false if there is none
  // or it no longer matches the word lists (e.g. a CSV was edited).
  function restoreProgress() {
    const saved = readProgress()[comboKey()];
    if (!saved || !Array.isArray(saved.remaining)) return false;
    const byId = new Map(words.map((w) => [w.id, w]));
    const remaining = saved.remaining.map((id) => byId.get(id));
    const cur = byId.get(saved.current);
    if (!cur || remaining.some((w) => !w) || remaining.length >= saved.size) return false;
    deck = remaining;
    deckSize = saved.size;
    current = cur;
    history = (Array.isArray(saved.history) ? saved.history : [])
      .map((h) => ({ word: byId.get(h.id), prompt: h.prompt }))
      .filter((h) => h.word);
    renderCard(promptOr(cur, saved.prompt));
    return true;
  }

  // Shows the saved round if there is one, otherwise starts a new one.
  function startOrResume() {
    if (!restoreProgress()) {
      buildDeck();
      showNext();
    }
  }

  function showNext() {
    if (!deck.length) buildDeck();
    if (!deck.length) { showEmpty(); return; }
    if (current) history.push({ word: current, prompt: currentPrompt });
    current = deck.pop();
    renderCard(pickPrompt(current));
    saveProgress();
  }

  // Goes back one card; the card being left returns to the top of the deck, so Next shows it again.
  function showPrev() {
    if (!history.length) return;
    deck.push(current);
    const prev = history.pop();
    current = prev.word;
    renderCard(promptOr(current, prev.prompt));
    saveProgress();
  }

  function roundStatus() {
    const seen = deckSize - deck.length;
    statusEl.textContent = `Card ${seen} of ${deckSize} in this round`;
    prevBtn.disabled = !history.length;
  }

  // ---- Mode: spaced repetition (checked) or one shuffled pass through the cards ----
  const useSrs = () => srsEl.checked;

  function updateStatus() {
    if (useSrs()) srsStatus();
    else roundStatus();
  }

  function selectionChanged() {
    if (useSrs()) srsSelectionChanged();
    else startOrResume();
  }

  // Shows the buttons and hint for the mode, and picks up where that mode left off.
  function applyMode() {
    const on = useSrs();
    gotBtn.hidden = !on;
    repeatBtn.hidden = !on;
    prevBtn.hidden = on;
    nextBtn.hidden = on;
    document.getElementById('hint-srs').hidden = !on;
    document.getElementById('hint-round').hidden = on;
    current = null;
    if (on) srsResume();
    else startOrResume();
  }

  // ---- Rendering ----

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // A labeled line on the answer side, e.g. "Synonym  doubtful, dubious".
  function field(label, value, cls) {
    const row = el('div', `field ${cls || ''}`);
    row.append(el('span', 'field-label', label), el('span', 'field-value', value));
    return row;
  }

  function resetFlip() {
    // Reset to the front without animating, so the new answer is never glimpsed.
    const inner = card.querySelector('.card-inner');
    inner.style.transition = 'none';
    card.classList.remove('flipped');
    void inner.offsetWidth;
    inner.style.transition = '';
  }

  function renderWord(word, prompt) {
    front.replaceChildren(
      el('span', 'meta', `${word.level} · ${word.pos}`),
      el('span', 'label', SIDE_LABELS[prompt]),
      el('div', prompt === 'word' ? 'prompt-word' : 'prompt-text', word[prompt]),
    );

    // The back lists every other side the word has, then the sample sentence.
    const fields = el('div', 'fields');
    for (const side of SIDES) {
      if (side === prompt || !word[side]) continue;
      if (side === 'word') {
        const head = el('div', 'answer-word', word.word);
        head.append(' ', el('span', 'pos', word.pos));
        fields.append(head);
      } else {
        fields.append(field(SIDE_LABELS[side], word[side], side));
      }
    }
    back.replaceChildren(el('span', 'meta', word.level), el('span', 'label', 'Answer'), fields);
    if (word.example) back.append(el('p', 'example', word.example));
  }

  function renderPart(part) {
    front.replaceChildren(
      el('span', 'meta', `${part.level} · ${part.pos}`),
      el('span', 'label', 'Word part'),
      el('div', 'prompt-word', part.word),
    );
    const fields = el('div', 'fields');
    const head = el('div', 'answer-word', part.word);
    head.append(' ', el('span', 'pos', part.pos));
    fields.append(head, field('Meaning', part.definition, 'definition'));
    if (part.explanation) fields.append(field('Note', part.explanation));
    back.replaceChildren(el('span', 'meta', part.level), el('span', 'label', 'Answer'), fields);
    if (part.example) back.append(el('p', 'example', part.example));
  }

  function renderCard(prompt) {
    currentPrompt = prompt;
    resetFlip();
    if (current.kind === 'part') renderPart(current);
    else renderWord(current, prompt);
    updateStatus();
  }

  // No card can be shown, e.g. only Antonym is checked for a level whose words have none.
  function showEmpty() {
    current = null;
    currentPrompt = null;
    resetFlip();
    front.replaceChildren(el('div', 'prompt-text', 'No cards match these settings.'));
    back.replaceChildren();
    statusEl.textContent = 'Check another level or side to show on the front.';
  }

  function flip() {
    if (!current) return;
    card.classList.toggle('flipped');
  }

  // Keeps at least one box checked in a group; returns false if the change was undone.
  function enforceOne(container, input) {
    if (!container.querySelector('input:checked')) {
      input.checked = true;
      return false;
    }
    return true;
  }

  function buildLevelCheckboxes(settings) {
    for (const level of LEVELS) {
      const nWords = words.filter((w) => w.level === level && w.kind === 'word').length;
      const nParts = words.filter((w) => w.level === level && w.kind === 'part').length;
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.autocomplete = 'off';
      input.value = level;
      input.checked = settings.levels.includes(level);
      label.append(input, ` ${level} `, el('span', 'count', `(${nWords} words, ${nParts} parts)`));
      levelsEl.append(label);
    }
  }

  async function init() {
    const settings = loadSettings();
    for (const input of frontsEl.querySelectorAll('input')) {
      input.checked = settings.fronts.includes(input.value);
    }
    srsEl.checked = settings.srs !== false;

    try {
      const [wordRows, partRows] = await Promise.all([loadCSV('psat-words.csv'), loadCSV('psat-word-parts.csv')]);
      const vocab = wordRows.map((r) => ({
        kind: 'word',
        word: r.Word,
        pos: r['Part of Speech'],
        definition: r.Definition,
        synonym: r.Synonym,
        antonym: r.Antonym,
        example: r.Example,
        level: r.Level,
        // Each English word is listed once, so the word itself is a stable id.
        id: r.Word,
      }));
      const parts = partRows.map((r) => ({
        kind: 'part',
        word: r.Part,
        pos: r.Type,
        definition: r.Meaning,
        explanation: r.Explanation,
        example: r.Examples,
        level: r.Level,
        id: `part:${r.Part}`,
      }));
      words = [...vocab, ...parts];
      words.forEach((w) => { w.key = w.id; });
    } catch (err) {
      statusEl.textContent = `Could not load the word list (${err.message}).`;
      return;
    }

    buildLevelCheckboxes(settings);

    frontsEl.addEventListener('change', (e) => {
      if (!enforceOne(frontsEl, e.target)) {
        statusEl.textContent = 'At least one side must stay checked.';
        return;
      }
      saveSettings();
      selectionChanged();
    });

    levelsEl.addEventListener('change', (e) => {
      if (!enforceOne(levelsEl, e.target)) {
        statusEl.textContent = 'At least one level must stay checked.';
        return;
      }
      saveSettings();
      selectionChanged();
    });

    card.addEventListener('click', flip);
    gotBtn.addEventListener('click', () => grade(true));
    repeatBtn.addEventListener('click', () => grade(false));
    nextBtn.addEventListener('click', showNext);
    prevBtn.addEventListener('click', showPrev);
    srsEl.addEventListener('change', () => {
      saveSettings();
      applyMode();
    });
    resetBtn.addEventListener('click', () => {
      if (useSrs()) {
        if (!window.confirm('Reset spaced repetition for the cards in play? They will come back as new cards.')) return;
        resetSelected();
      } else {
        if (!window.confirm('Reset progress and start a new shuffled round with these settings?')) return;
        clearProgress();
        buildDeck();
        showNext();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SUMMARY') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      else if (useSrs()) {
        if (e.key === '1') { e.preventDefault(); grade(true); }
        else if (e.key === '2') { e.preventDefault(); grade(false); }
      }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); showNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showPrev(); }
    });

    card.setAttribute('aria-disabled', 'false');
    nextBtn.disabled = false;
    gotBtn.disabled = false;
    repeatBtn.disabled = false;
    resetBtn.disabled = false;
    loadSrs();
    applyMode();
  }

  // A mobile browser that reloads a tab after it was in the background can
  // restore checkbox states by position once the page has loaded. The level
  // checkboxes are added by script, so the positions shift and, for example,
  // Spaced repetition can come back unchecked. The saved settings are the truth.
  function restoreCheckboxes() {
    const s = loadSettings();
    let frontsChanged = false;
    for (const input of frontsEl.querySelectorAll('input')) {
      const on = s.fronts.includes(input.value);
      if (input.checked !== on) { input.checked = on; frontsChanged = true; }
    }
    const srsOn = s.srs !== false;
    if (srsEl.checked !== srsOn) {
      srsEl.checked = srsOn;
      if (words.length) applyMode();
    } else if (frontsChanged && words.length) {
      selectionChanged();
    }
  }
  window.addEventListener('pageshow', restoreCheckboxes);

  // Offline use (see sw.js). The footer shows the version of the saved copy the page runs on,
  // so after an update you can check that the new one is installed.
  function showVersion(text) {
    document.getElementById('version').textContent = text;
  }

  function askVersion(worker) {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => showVersion(`Version ${e.data} · saved for offline use`);
    worker.postMessage('version', [channel.port2]);
  }

  function setupOffline() {
    if (!('serviceWorker' in navigator)) {
      showVersion('Version: this browser cannot save the app for offline use');
      return;
    }
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    if (hadController) askVersion(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // A new version took over: reload so the page runs the files it just saved.
      // Settings and progress are in localStorage, so the same card comes back.
      if (hadController) {
        if (!reloading) { reloading = true; location.reload(); }
      } else {
        askVersion(navigator.serviceWorker.controller);
      }
    });
    navigator.serviceWorker.register('sw.js')
      .catch(() => showVersion('Version: could not save the app for offline use'));
    // Asks the browser not to clear saved data when space runs low (Android/Chrome; ignored elsewhere).
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }

  init();
  setupOffline();
})();
