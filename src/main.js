const API_ROOT = 'https://your-energy.b.goit.study/api';
const FAVORITES_KEY = 'your-energy-favorites-v1';
const QUOTE_KEY = 'your-energy-quote-v1';
const FILTER_KEYS = { Muscles: 'muscles', 'Body parts': 'bodypart', Equipment: 'equipment' };
const pageKind = document.body.dataset.page;
const $ = (selector, root = document) => root.querySelector(selector);
const results = $('#results');
const status = $('#status');
const pagination = $('#pagination');
const state = { filter: 'Muscles', category: '', page: 1, keyword: '', request: null, currentExercise: null };
let activeDetailRequest;

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}
function setStatus(message = '') { if (status) status.textContent = message; }
function safeStorageGet(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function safeStorageSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
function getFavorites() {
  const data = safeStorageGet(FAVORITES_KEY, []);
  return Array.isArray(data) ? data.filter(item => item && typeof item._id === 'string') : [];
}
function isFavorite(id) { return getFavorites().some(item => item._id === id); }
function setFavorite(exercise, saved) {
  const data = getFavorites().filter(item => item._id !== exercise._id);
  if (saved) data.unshift(exercise);
  return safeStorageSet(FAVORITES_KEY, data);
}
function formatName(value = '') {
  return String(value || '').replace(/^./, c => c.toUpperCase());
}
function formatRating(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(1) : '—';
}
function normalizeImage(input) {
  try { const url = new URL(input); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
async function api(path, { query, signal, method = 'GET', body } = {}) {
  const url = new URL(API_ROOT + path);
  if (query) for (const [key, value] of Object.entries(query)) {
    if (value !== '' && value !== undefined) url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, { signal, method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(typeof data.message === 'string' ? data.message : `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function categoryCard(item) {
  const li = element('li');
  const button = element('button', 'category-card');
  button.type = 'button';
  button.dataset.category = item.name;
  button.setAttribute('aria-label', `Show exercises for ${item.name}`);
  const img = element('img');
  const src = normalizeImage(item.imgURL);
  if (src) img.src = src;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  const label = element('span');
  label.append(element('strong', '', formatName(item.name)), element('small', '', item.filter));
  button.append(img, label);
  li.append(button);
  return li;
}
function exerciseCard(exercise, favorites = false) {
  const li = element('li', 'exercise-card');
  li.dataset.exercise = exercise._id;
  const top = element('div', 'card-top');
  top.append(element('span', 'workout-tag', 'WORKOUT'));
  if (!favorites) {
    const rating = element('span', 'card-rating', formatRating(exercise.rating) + ' ');
    rating.append(element('span', 'star', '★')); top.append(rating);
  } else {
    const remove = element('button', 'favorite-remove', '×');
    remove.type = 'button'; remove.dataset.remove = exercise._id;
    remove.setAttribute('aria-label', `Remove ${exercise.name} from favorites`); top.append(remove);
  }
  const start = element('button', 'start-button', 'Start →');
  start.type = 'button'; start.dataset.open = exercise._id;
  start.setAttribute('aria-label', `Start ${exercise.name}`); top.append(start);
  const title = element('div', 'card-title');
  const icon = element('span', 'runner', '↗'); icon.setAttribute('aria-hidden', 'true');
  title.append(icon, element('h3', '', formatName(exercise.name)));
  const meta = element('div', 'card-meta');
  for (const [label, value] of [
    ['Burned calories: ', `${exercise.burnedCalories ?? '—'} / ${exercise.time ?? '—'} min`],
    ['Body part: ', exercise.bodyPart ?? '—'],
    ['Target: ', exercise.target ?? '—'],
  ]) {
    const span = element('span', '', label); span.append(element('b', '', String(value))); meta.append(span);
  }
  li.append(top, title, meta); return li;
}
function renderEmpty(message, link = false) {
  const li = element('li', 'empty-state', message);
  if (link) {
    const a = element('a', '', ' Explore exercises.'); a.href = './index.html'; li.append(a);
  }
  results.replaceChildren(li);
}
function renderPagination(totalPages, selectedPage, onChange) {
  totalPages = Number(totalPages) || 0;
  pagination.replaceChildren();
  pagination.hidden = totalPages < 2;
  if (pagination.hidden) return;
  const addButton = (text, page, label, disabled = false, current = false) => {
    const button = element('button', '', text); button.type = 'button'; button.disabled = disabled;
    button.setAttribute('aria-label', label); if (current) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => onChange(page)); pagination.append(button);
  };
  addButton('‹', selectedPage - 1, 'Previous page', selectedPage === 1);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(p => p === 1 || p === totalPages || Math.abs(p - selectedPage) <= 1);
  let previous = 0;
  for (const page of pages) {
    if (previous && page - previous > 1) pagination.append(element('span', '', '…'));
    addButton(String(page), page, `Page ${page}`, false, page === selectedPage); previous = page;
  }
  addButton('›', selectedPage + 1, 'Next page', selectedPage === totalPages);
}
function updateFilterControls() {
  for (const button of document.querySelectorAll('[data-filter]')) {
    const selected = button.dataset.filter === state.filter;
    button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
  }
  const heading = $('#category-heading'); if (heading) heading.textContent = state.category ? ' / ' + formatName(state.category) : '';
  const form = $('#search-form'); if (form) form.hidden = !state.category;
  const back = $('#back-categories'); if (back) back.hidden = !state.category;
}
function perPage() {
  if (state.category) return matchMedia('(min-width: 768px)').matches ? 10 : 8;
  return matchMedia('(min-width: 768px)').matches ? 12 : 9;
}
async function loadExercises() {
  if (!results || pageKind !== 'home') return;
  state.request?.abort(); const controller = new AbortController(); state.request = controller;
  updateFilterControls(); results.replaceChildren(); setStatus('Loading exercises…'); pagination.hidden = true;
  results.className = state.category ? 'exercise-grid' : 'category-grid';
  try {
    const query = { page: state.page, limit: perPage() };
    if (state.category) { query[FILTER_KEYS[state.filter]] = state.category; query.keyword = state.keyword; }
    else query.filter = state.filter;
    const data = await api(state.category ? '/exercises' : '/filters', { query, signal: controller.signal });
    if (controller.signal.aborted) return;
    if (!Array.isArray(data.results)) throw new Error('Unexpected API response.');
    if (data.results.length === 0) { setStatus(''); renderEmpty('No exercises found. Try a different name.'); return; }
    results.replaceChildren(...data.results.map(item => state.category ? exerciseCard(item) : categoryCard(item)));
    setStatus('');
    renderPagination(data.totalPages, state.page, page => { state.page = page; loadExercises(); });
  } catch (error) {
    if (controller.signal.aborted) return;
    setStatus('Exercises could not be loaded. Please try again.');
    const li = element('li', 'empty-state');
    const retry = element('button', 'outline-button', 'Try again'); retry.type = 'button'; retry.addEventListener('click', loadExercises);
    li.append(retry); results.replaceChildren(li);
  }
}
function renderFavorites() {
  if (pageKind !== 'favorites' || !results) return;
  const list = getFavorites();
  const limit = matchMedia('(min-width: 768px)').matches ? 10 : 8;
  const total = Math.ceil(list.length / limit);
  state.page = Math.min(state.page, Math.max(1, total));
  setStatus('');
  if (!list.length) { renderEmpty('Your favorites list is empty.', true); pagination.hidden = true; return; }
  results.replaceChildren(...list.slice((state.page - 1) * limit, state.page * limit).map(item => exerciseCard(item, true)));
  renderPagination(total, state.page, page => { state.page = page; renderFavorites(); });
}
async function loadQuote() {
  const text = $('#quote-text'); const author = $('#quote-author'); if (!text || !author) return;
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
  let cached = safeStorageGet(QUOTE_KEY, null);
  if (cached?.day !== day) {
    try { const data = await api('/quote'); if (typeof data.quote !== 'string') throw new Error('Invalid quote');
      cached = { day, quote: data.quote, author: data.author }; safeStorageSet(QUOTE_KEY, cached);
    } catch { if (!cached) { text.textContent = 'The daily quote is currently unavailable. Try again later.'; author.textContent = ''; return; } }
  }
  text.textContent = cached.quote; author.textContent = cached.author || '';
}
const exerciseDialog = $('#exercise-dialog');
const ratingDialog = $('#rating-dialog');
const detail = $('#exercise-detail');
function renderDetails(exercise) {
  const img = element('img', 'detail-photo');
  const url = normalizeImage(exercise.gifUrl); if (url) img.src = url;
  img.alt = `Demonstration of ${exercise.name}`;
  const content = element('div', 'detail-body');
  const heading = element('h2', '', formatName(exercise.name)); heading.id = 'modal-heading';
  const rating = element('p', 'detail-rating', formatRating(exercise.rating) + ' ');
  const stars = element('span', 'star', '★'.repeat(Math.max(0, Math.min(5, Math.round(Number(exercise.rating) || 0))))); rating.append(stars);
  const list = element('dl', 'detail-stats');
  for (const [label, value] of [['Target', exercise.target], ['Body part', exercise.bodyPart], ['Equipment', exercise.equipment], ['Popular', exercise.popularity], ['Burned calories', `${exercise.burnedCalories ?? '—'} / ${exercise.time ?? '—'} min`]]) {
    const wrapper = element('div'); wrapper.append(element('dt', '', label), element('dd', '', String(value ?? '—'))); list.append(wrapper);
  }
  const description = element('p', 'detail-description', exercise.description || 'No detailed description is available.');
  const actions = element('div', 'modal-actions');
  const save = element('button', 'light-button', isFavorite(exercise._id) ? 'Remove from favorites ♡' : 'Add to favorites ♡');
  save.type = 'button'; save.id = 'favorite-toggle';
  save.addEventListener('click', () => {
    const add = !isFavorite(exercise._id);
    if (!setFavorite(exercise, add)) { save.textContent = 'Storage unavailable'; return; }
    save.textContent = add ? 'Remove from favorites ♡' : 'Add to favorites ♡';
    if (pageKind === 'favorites') renderFavorites();
  });
  const rate = element('button', 'outline-button', 'Give a rating'); rate.type = 'button'; rate.id = 'give-rating'; rate.addEventListener('click', showRating);
  actions.append(save, rate); content.append(heading, rating, list, description, actions);
  detail.replaceChildren(img, content);
}
async function openExercise(id) {
  activeDetailRequest?.abort(); const controller = new AbortController(); activeDetailRequest = controller;
  const loading = element('h2', '', 'Loading exercise…'); loading.id = 'modal-heading'; detail.replaceChildren(loading);
  if (!exerciseDialog.open) exerciseDialog.showModal();
  try {
    const exercise = await api('/exercises/' + encodeURIComponent(id), { signal: controller.signal });
    if (controller.signal.aborted || !exerciseDialog.open) return;
    state.currentExercise = exercise; renderDetails(exercise);
  } catch {
    if (controller.signal.aborted || !exerciseDialog.open) return;
    const cached = getFavorites().find(item => item._id === id);
    if (cached) { state.currentExercise = cached; renderDetails(cached); }
    else loading.textContent = 'Unable to load exercise details. Please try again.';
  }
}
function showRating() {
  if (!state.currentExercise) return;
  exerciseDialog.close(); $('#rating-form').reset();
  $('#rating-status').textContent = ''; $('#rating-value').textContent = 'Choose a rating';
  for (const label of document.querySelectorAll('.stars label')) label.classList.remove('active');
  ratingDialog.showModal();
}
function initializeDialogs() {
  for (const dialog of [exerciseDialog, ratingDialog]) {
    if (!dialog) continue;
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    $('[data-close]', dialog).addEventListener('click', () => dialog.close());
  }
  exerciseDialog?.addEventListener('close', () => { activeDetailRequest?.abort(); });
  $('#rating-form')?.addEventListener('change', event => {
    if (event.target.name !== 'rate') return;
    const value = Number(event.target.value); $('#rating-value').textContent = `${value}.0 / 5`;
    for (const label of document.querySelectorAll('.stars label')) label.classList.toggle('active', Number($('input', label).value) <= value);
  });
  $('#rating-form')?.addEventListener('submit', async event => {
    event.preventDefault(); const form = event.target; const submit = $('button[type=submit]', form);
    const output = $('#rating-status'); const rate = Number(new FormData(form).get('rate')); const exerciseId = state.currentExercise?._id;
    if (!exerciseId || rate < 1 || rate > 5 || !form.reportValidity()) return;
    submit.disabled = true; output.textContent = 'Sending…';
    try {
      const exercise = await api('/exercises/' + encodeURIComponent(exerciseId) + '/rating', { method: 'PATCH', body: { rate, email: $('#rating-email').value.trim(), review: $('#rating-review').value.trim() } });
      output.textContent = 'Thank you! Your rating was added.';
      if (exercise._id && isFavorite(exercise._id)) setFavorite(exercise, true);
      if (pageKind === 'favorites') renderFavorites(); else loadExercises();
      setTimeout(() => { if (ratingDialog.open && output.textContent.startsWith('Thank you')) ratingDialog.close(); }, 1200);
    } catch (error) { output.textContent = error.status === 409 ? 'This email has already rated this exercise.' : 'Rating could not be sent. Please try again.'; }
    finally { submit.disabled = false; }
  });
}
function initializeSubscribe() {
  $('#subscribe-form')?.addEventListener('submit', async event => {
    event.preventDefault(); const form = event.target; if (!form.reportValidity()) return;
    const button = $('button', form); const output = $('#subscribe-status');
    button.disabled = true; output.textContent = 'Subscribing…';
    try { await api('/subscription', { method: 'POST', body: { email: $('#subscribe-email').value.trim() } }); form.reset(); output.textContent = 'Thank you for subscribing!'; }
    catch (error) { output.textContent = error.status === 409 ? 'This email is already subscribed.' : 'Subscription could not be sent. Please try again.'; }
    finally { button.disabled = false; }
  });
}
function initializeNav() {
  const menu = $('#menu-button'); const links = $('#navigation-links');
  for (const a of document.querySelectorAll('[data-nav]')) if (a.dataset.nav === pageKind) a.setAttribute('aria-current', 'page');
  menu?.addEventListener('click', () => {
    const open = links.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && links?.classList.contains('open')) { links.classList.remove('open'); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-label','Open menu'); menu.focus(); } });
}
results?.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.category) {
    state.category = button.dataset.category; state.keyword = ''; state.page = 1; $('#exercise-search').value = ''; loadExercises();
  } else if (button.dataset.open) openExercise(button.dataset.open);
  else if (button.dataset.remove) { if (setFavorite({ _id: button.dataset.remove }, false)) renderFavorites(); }
});
for (const button of document.querySelectorAll('[data-filter]')) {
  button.addEventListener('click', () => { state.filter = button.dataset.filter; state.category = ''; state.keyword = ''; state.page = 1; $('#exercise-search').value = ''; loadExercises(); });
}
$('#back-categories')?.addEventListener('click', () => { state.category = ''; state.keyword = ''; state.page = 1; $('#exercise-search').value = ''; loadExercises(); });
$('#search-form')?.addEventListener('submit', event => { event.preventDefault(); state.keyword = $('#exercise-search').value.trim(); state.page = 1; loadExercises(); });
let searchTimer;
$('#exercise-search')?.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { if (state.category) { state.keyword = $('#exercise-search').value.trim(); state.page = 1; loadExercises(); } }, 350); });
matchMedia('(min-width: 768px)').addEventListener('change', () => { state.page = 1; pageKind === 'favorites' ? renderFavorites() : loadExercises(); });
initializeNav(); initializeDialogs(); initializeSubscribe(); loadQuote();
if (pageKind === 'favorites') renderFavorites(); else loadExercises();
