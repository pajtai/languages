(() => {
  const STORAGE_KEY = 'hungarian-flashcards-settings';
  const PROGRESS_KEY = 'hungarian-flashcards-progress';
  const SRS_KEY = 'hungarian-flashcards-srs';

  const card = document.getElementById('card');
  const front = card.querySelector('.front');
  const back = card.querySelector('.back');
  const nextBtn = document.getElementById('next');
  const gotBtn = document.getElementById('got');
  const repeatBtn = document.getElementById('repeat');
  const resetBtn = document.getElementById('reset');
  const prevBtn = document.getElementById('prev');
  const statusEl = document.getElementById('status');
  const languagesEl = document.getElementById('languages');
  const listsEl = document.getElementById('lists');
  const autoplayEl = document.getElementById('autoplay');
  const srsEl = document.getElementById('srs-mode');
  const voiceInfoEl = document.getElementById('voice-info');
  const speech = 'speechSynthesis' in window ? window.speechSynthesis : null;

  let words = [];
  let lists = [];
  // One shuffled pass (spaced repetition off).
  let deck = [];
  let deckSize = 0;
  // Cards already shown this round, oldest first, for the Previous button: { word, prompt }.
  let history = [];
  let current = null;
  let currentPrompt = null;
  let voice = null;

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

  // Lists are saved by number ("1" to "14"). With no saved settings every list is selected.
  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && s.languages && s.languages.length && s.lists && s.lists.length) return s;
    } catch (e) { /* ignore bad saved settings */ }
    return { languages: ['english', 'hungarian'], lists: null, autoplay: false, srs: true };
  }

  function checkedValues(container) {
    return [...container.querySelectorAll('input:checked')].map((i) => i.value);
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      languages: checkedValues(languagesEl),
      lists: checkedValues(listsEl),
      autoplay: autoplayEl.checked,
      srs: srsEl.checked,
    }));
  }

  // ---- Spaced repetition ----
  // Gaps are counted in cards, not time. "Repeat" brings a word back after MIN_GAP
  // other cards; each "Got it" doubles the word's gap (a new word starts at NEW_GAP).
  // A word is one card whichever side is shown first.
  const MIN_GAP = 5;
  const NEW_GAP = 20;

  // Saved state:
  //   count:   cards graded so far; the clock that gaps are measured on
  //   cards:   { key: [due, gap] } for each word graded at least once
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

  // One key per English-Hungarian pair, so a word listed twice is learned once.
  function assignKeys() {
    const first = new Map();
    for (const w of words) {
      const pair = `${w.english}\u0000${w.hungarian}`;
      if (!first.has(pair)) first.set(pair, w.id);
      w.key = first.get(pair);
    }
  }

  // The words in the selected lists, one per key.
  function pool() {
    const selected = new Set(checkedValues(listsEl));
    const m = new Map();
    for (const w of words) if (selected.has(w.list) && !m.has(w.key)) m.set(w.key, w);
    return m;
  }

  // Next card: the most overdue word, else a random new word,
  // else (all seen, none due) the word due soonest.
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
    const languages = checkedValues(languagesEl);
    renderCard(languages.includes(prompt) ? prompt : pickPrompt());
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

  // Forgets the selected lists' words, so they come back as new words.
  function resetSelected() {
    const keys = pool();
    for (const k of keys.keys()) delete srs.cards[k];
    current = null;
    nextCard();
  }

  // After a lists change, keeps the current card if it is still selected.
  function srsSelectionChanged() {
    if (current && pool().has(current.key)) srsStatus();
    else nextCard();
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
    const tag = current && srs.cards[current.key] ? 'Review' : 'New word';
    statusEl.textContent = `${tag} · ${seen} of ${cards.size} words seen · ${due} due`;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Builds a shuffled deck so no card repeats until every selected word has been shown.
  // Some words are in several lists (e.g. the animals in Zoo); each English-Hungarian
  // pair goes in the deck only once.
  function buildDeck() {
    const selected = new Set(checkedValues(listsEl));
    const seen = new Set();
    const picked = [];
    for (const w of words) {
      if (!selected.has(w.list)) continue;
      const key = `${w.english}\u0000${w.hungarian}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push(w);
    }
    deck = shuffle(picked);
    deckSize = deck.length;
    history = [];
    current = null;
  }

  // Progress is stored per list combination, so switching lists and back resumes the round.
  function comboKey() {
    return checkedValues(listsEl).join(',');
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

  // Restores the saved round for the selected lists; returns false if there is none
  // or it no longer matches the word list (e.g. the CSV was edited).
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
    const languages = checkedValues(languagesEl);
    renderCard(languages.includes(saved.prompt) ? saved.prompt : pickPrompt());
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
    if (!deck.length) return;
    if (current) history.push({ word: current, prompt: currentPrompt });
    current = deck.pop();
    renderCard(pickPrompt());
    saveProgress();
  }

  // Goes back one card; the card being left returns to the top of the deck, so Next shows it again.
  function showPrev() {
    if (!history.length) return;
    deck.push(current);
    const prev = history.pop();
    current = prev.word;
    const languages = checkedValues(languagesEl);
    renderCard(languages.includes(prev.prompt) ? prev.prompt : pickPrompt());
    saveProgress();
  }

  function roundStatus() {
    const seen = deckSize - deck.length;
    statusEl.textContent = `Card ${seen} of ${deckSize} in this round`;
    prevBtn.disabled = !history.length;
  }

  // ---- Mode: spaced repetition (checked) or one shuffled pass through the words ----
  const useSrs = () => srsEl.checked;

  function updateStatus() {
    if (useSrs()) srsStatus();
    else roundStatus();
  }

  function saveState() {
    if (useSrs()) saveSrs();
    else saveProgress();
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

  function el(cls, text) {
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = text;
    return span;
  }

  // Prefers a Hungarian voice (e.g. Tünde on macOS).
  function pickVoice() {
    if (!speech) return;
    const voices = speech.getVoices();
    const lang = (v) => v.lang.replace('_', '-').toLowerCase();
    voice = voices.find((v) => lang(v) === 'hu-hu')
      || voices.find((v) => lang(v).startsWith('hu'))
      || null;
    if (voice) voiceInfoEl.textContent = `Voice: ${voice.name} (${voice.lang})`;
    else if (voices.length) voiceInfoEl.textContent = 'No Hungarian voice found on this device; the browser will try its default.';
  }

  // Makes an entry speakable: drops notes in parentheses and reads both
  // alternatives of a pair ("a / b" -> "a, b").
  function speechText(hungarian) {
    return hungarian
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\s*\/\s*/g, ', ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s,]+|[\s,]+$/g, '');
  }

  function speak(word) {
    if (!word) return;
    speakText(speechText(word.hungarian));
  }

  function speakText(text) {
    if (!speech || !text) return;
    speech.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : 'hu-HU';
    if (voice) u.voice = voice;
    u.rate = 0.85;
    speech.speak(u);
  }

  function speakButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'speak';
    btn.textContent = '🔊';
    btn.title = 'Play Hungarian audio (S)';
    btn.setAttribute('aria-label', 'Play Hungarian audio');
    btn.hidden = !speech;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      speak(current);
    });
    return btn;
  }

  function hungarian(word) {
    const span = el('hu', word.hungarian);
    span.lang = 'hu';
    return span;
  }

  // The list's topic, plus the list name when the topic is only part of it
  // ("Seasons" is in "Numbers, Seasons, Days, Months").
  function meta(word) {
    return word.topic === word.listName ? word.listName : `${word.listName} · ${word.topic}`;
  }

  function renderFace(face, word, side, label) {
    face.replaceChildren(el('meta', meta(word)), el('label', label));
    if (side === 'english') {
      face.append(el('en', word.english), speakButton());
    } else if (side === 'hungarian') {
      face.append(hungarian(word), speakButton());
    } else if (side === 'hungarian-answer') {
      face.append(hungarian(word), el('type', word.type), speakButton());
    } else {
      face.append(el('en', word.english), el('type', word.type), speakButton());
    }
  }

  function pickPrompt() {
    const languages = checkedValues(languagesEl);
    return languages[Math.floor(Math.random() * languages.length)];
  }

  function renderCard(prompt) {
    currentPrompt = prompt;
    if (speech) speech.cancel();

    // Reset to the front without animating, so the new answer is never glimpsed.
    const inner = card.querySelector('.card-inner');
    inner.style.transition = 'none';
    card.classList.remove('flipped');
    void inner.offsetWidth;
    inner.style.transition = '';

    if (prompt === 'english') {
      renderFace(front, current, 'english', 'English');
      renderFace(back, current, 'hungarian-answer', 'Hungarian');
    } else {
      renderFace(front, current, 'hungarian', 'Hungarian');
      renderFace(back, current, 'english-answer', 'English');
    }

    updateStatus();
    if (prompt === 'hungarian' && autoplayEl.checked) speak(current);
  }

  function flip() {
    if (!current) return;
    const flipped = card.classList.toggle('flipped');
    // With an English prompt the Hungarian is on the back, so play it on reveal.
    if (flipped && currentPrompt === 'english' && autoplayEl.checked) speak(current);
  }

  // Keeps at least one box checked in a group; returns false if the change was undone.
  function enforceOne(container, input) {
    if (!container.querySelector('input:checked')) {
      input.checked = true;
      return false;
    }
    return true;
  }

  function buildListCheckboxes(settings) {
    const actions = listsEl.querySelector('.list-actions');
    for (const list of lists) {
      const count = words.filter((w) => w.list === list.num).length;
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.autocomplete = 'off';
      input.value = list.num;
      input.checked = !settings.lists || settings.lists.includes(list.num);
      label.append(input, ` ${list.name} `, el('count', `(${count})`));
      listsEl.insertBefore(label, actions);
    }
    if (!listsEl.querySelector('input:checked')) listsEl.querySelector('input').checked = true;
  }

  const guide = document.getElementById('pron-guide');

  function setupGuide() {
    document.getElementById('guide-link').addEventListener('click', () => {
      guide.showModal();
      guide.scrollTop = 0;
    });
    guide.querySelector('.guide-close').addEventListener('click', () => guide.close());
    // Backdrop clicks target the dialog itself, but so do clicks on its padding,
    // so close only when the click is outside the dialog's box.
    guide.addEventListener('click', (e) => {
      if (e.target === guide) {
        const r = guide.getBoundingClientRect();
        const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (outside) guide.close();
        return;
      }
      const say = e.target.closest('[data-speak]');
      if (say) speakText(say.dataset.speak);
    });
    if (!speech) guide.querySelectorAll('.say').forEach((b) => { b.hidden = true; });
  }

  async function init() {
    const settings = loadSettings();
    for (const input of languagesEl.querySelectorAll('input')) {
      input.checked = settings.languages.includes(input.value);
    }
    autoplayEl.checked = !!settings.autoplay;
    srsEl.checked = settings.srs !== false;
    autoplayEl.addEventListener('change', saveSettings);
    if (speech) {
      pickVoice();
      speech.addEventListener('voiceschanged', pickVoice);
    } else {
      autoplayEl.disabled = true;
      voiceInfoEl.textContent = 'This browser does not support speech playback.';
    }

    try {
      const res = await fetch('hungarian-dictionary.csv');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = parseCSV(await res.text());
      const header = rows.shift();
      const idx = (name) => header.indexOf(name);
      words = rows.map((r) => ({
        english: r[idx('English')],
        hungarian: r[idx('Hungarian')],
        listName: r[idx('Category')],
        list: r[idx('Category Order')],
        topic: r[idx('Topic')],
        type: r[idx('Word Type')],
        listNum: r[idx('List #')],
      }));
      // Stable id for saved progress: list number plus position in that list.
      words.forEach((w, i) => { w.id = w.listNum ? `${w.list}#${w.listNum}` : `#${i}`; });
      assignKeys();
      const byNum = new Map();
      for (const w of words) if (!byNum.has(w.list)) byNum.set(w.list, w.listName);
      lists = [...byNum].map(([num, name]) => ({ num, name })).sort((a, b) => a.num - b.num);
    } catch (err) {
      statusEl.textContent = `Could not load the word list (${err.message}).`;
      return;
    }

    buildListCheckboxes(settings);

    languagesEl.addEventListener('change', (e) => {
      if (!enforceOne(languagesEl, e.target)) {
        statusEl.textContent = 'At least one language must stay checked.';
        return;
      }
      saveSettings();
      // Re-draw the current card with the new language choice rather than skipping it.
      renderCard(pickPrompt());
      saveState();
    });

    listsEl.addEventListener('change', (e) => {
      if (!enforceOne(listsEl, e.target)) {
        statusEl.textContent = 'At least one list must stay checked.';
        return;
      }
      saveSettings();
      selectionChanged();
    });

    document.getElementById('all-lists').addEventListener('click', () => {
      listsEl.querySelectorAll('input').forEach((i) => { i.checked = true; });
      saveSettings();
      selectionChanged();
    });

    card.addEventListener('click', flip);
    setupGuide();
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
        if (!window.confirm('Reset spaced repetition for the selected lists? Their words will come back as new words.')) return;
        resetSelected();
      } else {
        if (!window.confirm('Reset progress and start a new shuffled round for the selected lists?')) return;
        clearProgress();
        buildDeck();
        showNext();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SUMMARY' || guide.open) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      else if (e.key === 's' || e.key === 'S') { e.preventDefault(); speak(current); }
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
  // Auto-play can come back checked. The saved settings are the truth.
  function restoreCheckboxes() {
    const s = loadSettings();
    autoplayEl.checked = !!s.autoplay;
    let languagesChanged = false;
    for (const input of languagesEl.querySelectorAll('input')) {
      const on = s.languages.includes(input.value);
      if (input.checked !== on) { input.checked = on; languagesChanged = true; }
    }
    const srs = s.srs !== false;
    if (srsEl.checked !== srs) {
      srsEl.checked = srs;
      if (words.length) applyMode();
    } else if (languagesChanged && current) {
      renderCard(pickPrompt());
      saveState();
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
