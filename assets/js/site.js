'use strict';

/* плотная шапка после прокрутки + стрелка наверх */
const hdr = document.getElementById('hdr');
const toTop = document.getElementById('to-top');
const booking = document.getElementById('price');
const onScroll = () => {
  hdr.classList.toggle('stuck', scrollY > 30);
  const area = booking.getBoundingClientRect();
  toTop?.classList.toggle('show', scrollY > 280 && (area.top >= innerHeight || area.bottom <= 0));
};
onScroll(); addEventListener('scroll', onScroll, {passive:true});

/* доступная мобильная навигация */
const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.getElementById('site-nav');
const closeNav = () => {
  siteNav?.classList.remove('open');
  navToggle?.setAttribute('aria-expanded', 'false');
  navToggle?.setAttribute('aria-label', 'Открыть меню');
  document.body.classList.remove('nav-open');
};
navToggle?.addEventListener('click', () => {
  const open = !siteNav.classList.contains('open');
  siteNav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  document.body.classList.toggle('nav-open', open);
});
document.querySelectorAll('header a').forEach(a => a.addEventListener('click', closeNav));
addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

/* FAQ: при загрузке всё закрыто, одновременно открыт только один ответ */
const faqItems = [...document.querySelectorAll('.faq details')];
faqItems.forEach(item => {
  item.open = false;
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    faqItems.forEach(other => { if (other !== item) other.open = false; });
  });
});

/* Ручное переключение фотографий на первом экране. */
const scenes = document.querySelectorAll('.hero-media picture');
const controls = document.querySelector('.scene-controls');
const captions = ['Ужин у окон', 'Основной зал', 'Лекция', 'Круглые столы'];
let scene = 0;
controls.hidden = false;
controls.querySelectorAll('button').forEach((button, i) => {
  button.addEventListener('click', () => {
    scenes[scene].hidden = true;
    scene = (scene + (i ? 1 : -1) + scenes.length) % scenes.length;
    scenes[scene].hidden = false;
    controls.querySelector('span').textContent = captions[scene];
  });
});

const formatPhoto = document.querySelector('.format-view img');
document.querySelectorAll('#formats [data-img]').forEach(link => {
  const preview = () => {
    formatPhoto.src = '/assets/opt/' + link.dataset.img + '.webp';
    formatPhoto.alt = link.dataset.alt;
  };
  link.addEventListener('mouseenter', preview);
  link.addEventListener('focus', preview);
});

/* Стоимость аренды. Цену по запросу никогда не считаем нулевой. */
const rates = document.querySelector('.rates');
const hours = document.getElementById('hours');
const tables = document.getElementById('tables');
const tech = document.getElementById('tech');
const night = document.getElementById('night');
const cleaning = Number(document.getElementById('cleaning').dataset.cost);
const currency = new Intl.NumberFormat('ru-RU');
const rubles = n => currency.format(n) + ' ₽';
const requestSummary = document.getElementById('request-summary');
const requestField = document.querySelector('#request input[name="date"]');
const submitButton = document.querySelector('#request button[type="submit"]');
const requestDrafts = new Map();
let requestedService = '';
let estimate = '';
let includeEstimate = false;

function showRequest(service){
  if (!requestField.isConnected) return;
  requestDrafts.set(requestedService, requestField.value);
  requestedService = service;
  requestField.value = requestDrafts.get(service) || '';
  const tour = service === 'Просмотр зала';
  document.querySelector('#contact h2').textContent = service || 'Проверить дату';
  document.getElementById('booking-note').hidden = Boolean(service);
  document.getElementById('request-label').textContent = (tour ? 'Когда вам удобно приехать'
    : service ? 'Дата, формат питания и число гостей' : 'Дата, формат и число гостей') + ' (необязательно)';
  requestField.placeholder = tour ? 'Например, во вторник после 16:00'
    : service ? '14 марта, фуршет на 35 гостей' : '14 марта, день рождения, 35 гостей';
  if (!submitButton.disabled) submitButton.textContent = tour ? 'Договориться о просмотре'
    : service ? 'Запросить меню' : 'Проверить дату и получить расчёт';
  requestSummary.hidden = Boolean(service) || !includeEstimate;
}

function setStepper(output, value, min, max){
  const count = Math.max(min, Math.min(value, max));
  output.value = count;
  output.previousElementSibling.disabled = count <= min;
  output.nextElementSibling.disabled = count >= max;
  return count;
}

function extraLine(id, label, count, cost){
  const text = document.getElementById(id + '-label');
  text.parentElement.hidden = !count;
  text.textContent = label;
  document.getElementById(id + '-cost').textContent = cost;
}

function updateQuote(resetHours = false, userAction = true){
  const rate = rates.querySelector(':checked');
  const weekday = rate.id === 'weekday-rate';
  document.getElementById('night-option').hidden = !weekday;
  if (!weekday) night.checked = false;
  const min = Number(rate.dataset.min);
  const duration = setStepper(hours, resetHours ? min : Number(hours.value), min,
    night.checked ? 24 : Number(rate.dataset.max));
  const tableCount = setStepper(tables, Number(tables.value), 0, Number(tables.dataset.max));
  const technicalHours = setStepper(tech, Number(tech.value), 0, Infinity);
  const custom = night.checked || rate.value === 'short';
  const price = custom ? null : Number(rate.value);
  const tableCost = tableCount * Number(tables.dataset.cost);
  const extras = Array.from(document.querySelectorAll('.extras input:checked'), el => el.value);
  const waiting = extras.length > 0 || custom;
  const byRequest = 'По запросу';
  const total = custom ? null : price * duration + cleaning + tableCost + technicalHours * price / 2;
  const title = rate.closest('label').querySelector('b').textContent + (night.checked ? ' вне 10:00–23:00' : '');
  const totalText = custom ? byRequest : (waiting ? 'от ' : '') + rubles(total);
  const pending = document.getElementById('pending');

  document.getElementById('duration').textContent = 'Аренда за ' + duration + ' ч';
  document.getElementById('rent').textContent = custom ? byRequest : rubles(duration * price);
  document.getElementById('tech-price').textContent = custom ? byRequest : rubles(price / 2) + '/ч';
  extraLine('tables', 'Столы · ' + tableCount + ' шт.', tableCount, rubles(tableCost));
  extraLine('tech', 'Тех. часы · ' + technicalHours + ' ч', technicalHours,
    custom ? byRequest : rubles(technicalHours * price / 2));
  document.getElementById('total').textContent = totalText;
  document.getElementById('advance').textContent = waiting ? 'После расчёта' : rubles(total / 10);
  pending.hidden = !extras.length;
  pending.textContent = extras.length ? 'По запросу — ' + extras.join(', ').toLowerCase() + '.' : '';

  const lines = [title + ', ' + duration + ' ч' + (custom ? '' : ' за ' + rubles(duration * price)), 'клининг ' + rubles(cleaning)];
  if (tableCount) lines.push('столы ' + tableCount + ' шт. за ' + rubles(tableCost));
  if (technicalHours) lines.push('монтаж и демонтаж ' + technicalHours + ' ч' + (custom ? '' : ' за ' + rubles(technicalHours * price / 2)));
  lines.push(custom ? 'цена по запросу' : 'сумма ' + totalText);
  if (!waiting) lines.push('предоплата ' + rubles(total / 10));
  estimate = lines.join(' · ') + (extras.length ? '. ' + pending.textContent : '');
  const noun = tableCount === 1 ? 'стол' : tableCount < 5 ? 'стола' : 'столов';
  requestSummary.querySelector('p').textContent = title + ', ' + duration + ' ч' +
    (tableCount ? ', ' + tableCount + ' ' + noun : '') +
    (technicalHours ? ', монтаж и демонтаж ' + technicalHours + ' ч' : '') + '. ' +
    (custom ? 'Стоимость по запросу.' : 'Итого ' + totalText + ' с клинингом.') +
    (extras.length ? ' ' + pending.textContent : '');
  if (userAction){
    includeEstimate = true;
    showRequest('');
    window.trackGoal?.('price_calculated', {rate:night.checked ? 'night' : rate.value, hours:duration});
  }
}

updateQuote(true, false);
document.getElementById('options').hidden = false;
document.querySelector('.quote').hidden = false;
rates.addEventListener('change', () => updateQuote(true));
document.getElementById('options').addEventListener('change', () => updateQuote());
document.querySelectorAll('.stepper button').forEach(button => {
  button.addEventListener('click', () => {
    const output = button.parentElement.querySelector('output');
    output.value = Number(output.value) + (button === output.nextElementSibling ? 1 : -1);
    updateQuote();
  });
});
document.querySelectorAll('a[href="#price"]:not(.short-link)').forEach(link => {
  link.addEventListener('click', () => {
    includeEstimate = true;
    showRequest('');
    if (link.hasAttribute('data-tables')) {
      if (['short', '4000'].includes(rates.querySelector(':checked').value)) {
        document.getElementById('weekday-rate').checked = true;
        updateQuote(true);
      }
      tables.nextElementSibling.focus({preventScroll:true});
    }
  });
});
document.querySelector('.short-link').addEventListener('click', () => {
  rates.querySelector('[value="short"]').checked = true;
  updateQuote(true);
});
document.querySelectorAll('a[href="#contact"]').forEach(link => {
  link.addEventListener('click', () => {
    if (link.classList.contains('to-request')) includeEstimate = true;
    showRequest(link.dataset.request || '');
  });
});

/* Примеры со страниц мероприятий. При переходе цены считает тот же калькулятор. */
function openExample(){
  const examples = {
    "birthday": ["8000", 7, 0, 0],
    "wedding": ["8000", 6, 5, 0],
    "party": ["8000", 6, 0, 1],
    "conference": ["6000", 8, 0, 0],
    "shoot": ["4000", 10, 0, 0],
    "short": ["short", 2, 0, 0]
  };
  const key = location.hash.slice('#smeta-'.length);
  if (!location.hash.startsWith('#smeta-') || !Object.prototype.hasOwnProperty.call(examples, key)) return;
  const [rate, count, tableCount, setup] = examples[key];
  rates.querySelector('[value="' + rate + '"]').checked = true;
  night.checked = false;
  hours.value = count;
  tables.value = tableCount;
  tech.value = setup;
  document.querySelectorAll('.extras input').forEach(input => { input.checked = false; });
  document.querySelector('.extras').open = setup > 0;
  updateQuote();
}
openExample();
addEventListener('hashchange', openExample);

/* Видео загружается только после нажатия. Без JS остаётся плеер браузера. */
const tourTrack = document.querySelector('.tour-track');
const tourClips = [...tourTrack.querySelectorAll('video')];
const tourNav = document.querySelector('.tour-nav');
tourNav.hidden = false;
// Три ролика с привязкой к центру: начало, середина и конец ленты.
const tourStep = () => (tourTrack.scrollWidth - tourTrack.clientWidth) / 2;
function showLinkedTour() {
  const index = tourClips.findIndex(clip => '#' + clip.closest('figure').id === location.hash);
  if (index >= 0) tourTrack.scrollLeft = index * tourStep();
}
showLinkedTour();
window.addEventListener('hashchange', showLinkedTour);
tourNav.querySelectorAll('button').forEach((button, i) => {
  button.addEventListener('click', () => {
    const step = tourStep();
    if (!step) return;
    const current = Math.round(tourTrack.scrollLeft / step);
    const next = (current + (i ? 1 : -1) + tourClips.length) % tourClips.length;
    tourTrack.scrollTo({left:next * step, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
});
const tourObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting && !document.fullscreenElement && !target.webkitDisplayingFullscreen) target.pause();
  }
}) : null;
const players = [...document.querySelectorAll('.tour-player video')];
players.forEach(video => {
  const button = video.parentElement.querySelector('.tour-play');
  video.controls = false;
  button.hidden = false;
  button.addEventListener('click', () => {
    button.hidden = true;
    video.controls = true;
    video.focus({preventScroll:true});
    video.play().catch(() => {
      // Встроенные элементы управления остаются доступны для повторной попытки.
      video.controls = true;
    });
  });
  video.addEventListener('play', () => {
    players.forEach(other => { if (other !== video) other.pause(); });
    window.trackGoal?.('tour_play', {clip:video.closest('figure').id});
  });
  tourObserver?.observe(video);
});

/* просмотр фото: клик по карточке галереи открывает снимок целиком */
const lbEl = document.getElementById('lb');
const lbImg = document.getElementById('lb-img');
const shots = [...document.querySelectorAll('.gal figure')].map(f => ({
  src: f.dataset.full || f.querySelector('source[type="image/webp"]')?.srcset.split(',').pop().trim().split(' ')[0] || f.querySelector('img').getAttribute('src'),
  alt: f.querySelector('img').alt,
  cap: (f.querySelector('figcaption') || {}).textContent || ''
}));
const keepPhotoFocus = trapFocus(lbEl);
let lbTrigger;
let lbI = 0;
function lbShow(i){
  lbI = (i + shots.length) % shots.length;
  const s = shots[lbI];
  lbImg.src = s.src; lbImg.alt = s.alt;
  document.getElementById('lb-cap').textContent = s.cap;
  document.getElementById('lb-num').textContent = `${lbI + 1} / ${shots.length}`;
}
function lbOpen(i){
  lbShow(i);
  lbTrigger = document.querySelectorAll('.gal figure')[i];
  lbEl.classList.add('open');
  lbEl.querySelector('.lb-x').focus({preventScroll:true});
  addEventListener('keydown', keepPhotoFocus);
  document.body.style.overflow='hidden';
  window.trackGoal?.('gallery_open', {image:i + 1});
}
function lbClose(){
  removeEventListener('keydown', keepPhotoFocus);
  lbEl.classList.remove('open');
  document.body.style.overflow='';
  lbTrigger?.focus({preventScroll:true});
}
function lbGo(d){ lbShow(lbI + d); }
document.querySelectorAll('.gal figure').forEach((f, i) => {
  f.addEventListener('click', () => lbOpen(i));
  f.setAttribute('tabindex', '0');
  f.setAttribute('role', 'button');
  f.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(i); }
  });
});
const galTrack = document.querySelector('.gal');
window.galGo = function(dir){
  if (!galTrack) return;
  const card = galTrack.querySelector('figure');
  const gap = parseFloat(getComputedStyle(galTrack).gap) || 14;
  const step = (card ? card.getBoundingClientRect().width : 400) + gap;
  galTrack.scrollLeft += step * dir;
};
lbEl.addEventListener('click', e => { if (e.target === lbEl || e.target.classList.contains('lb-s')) lbClose(); });
addEventListener('keydown', e => {
  if (!lbEl.classList.contains('open')) return;
  if (e.key === 'Escape') lbClose();
  if (e.key === 'ArrowLeft') lbGo(-1);
  if (e.key === 'ArrowRight') lbGo(1);
});
// свайп на телефоне
let tx = 0;
lbEl.addEventListener('touchstart', e => tx = e.changedTouches[0].clientX, {passive:true});
lbEl.addEventListener('touchend', e => {
  const d = e.changedTouches[0].clientX - tx;
  if (Math.abs(d) > 55) lbGo(d < 0 ? 1 : -1);
}, {passive:true});

/* Яндекс Календарь загружается только после осознанного открытия окна пользователем. */
const calEl = document.getElementById('cal');
const calFrame = document.getElementById('cal-frame');
const calEmbed = document.getElementById('cal-embed');
const calFallbackLink = document.getElementById('cal-fallback-link');
const calWindow = calEmbed.querySelector('.cal-window');
const calTools = calEl.querySelector('.cal-tools');
const calPan = calEl.querySelector('.cal-pan');
const calZoom = document.getElementById('cal-zoom');
const calMonth = document.getElementById('cal-month');
const minCalendarWidth = 640; // Минимальная ширина сетки Яндекса в пикселях.
let calendarDate = '';
let enlarged = false;

function calendarMonths(){
  const moscow = new Intl.DateTimeFormat('ru-RU', {
    timeZone:'Europe/Moscow', year:'numeric', month:'numeric'
  }).formatToParts(new Date());
  const part = type => Number(moscow.find(item => item.type === type).value);
  const monthName = new Intl.DateTimeFormat('ru-RU', {month:'long', timeZone:'UTC'});
  calMonth.options.length = 1;
  for (let i = 0; i < 24; i++){
    const first = new Date(Date.UTC(part('year'), part('month') - 1 + i, 1));
    const label = monthName.format(first) + ' ' + first.getUTCFullYear();
    calMonth.add(new Option(label[0].toUpperCase() + label.slice(1), first.toISOString().slice(0,10)));
  }
}

function calSyncView(forceReload = false){
  const width = calWindow.clientWidth;
  if (!width || !calEl.classList.contains('open')) return;
  const narrow = width < minCalendarWidth;
  calTools.hidden = !narrow;
  if (!narrow) enlarged = false;
  const scale = narrow && !enlarged ? width / minCalendarWidth : 1;
  calPan.hidden = !enlarged;
  calWindow.classList.toggle('enlarged', enlarged);
  calZoom.setAttribute('aria-pressed', String(enlarged));
  calZoom.textContent = enlarged ? 'Уместить' : 'Увеличить';
  // Размер рамки задаём до загрузки, чтобы сам виджет не обрезал столбцы.
  calFrame.style.width = Math.max(width, minCalendarWidth) + 'px';
  calFrame.style.height = Math.ceil(calWindow.clientHeight / scale) + 'px';
  calFrame.style.transform = 'scale(' + scale + ')';
  if (!enlarged) calWindow.scrollLeft = 0;

  const url = new URL(width <= minCalendarWidth ? calFrame.dataset.srcMobile : calFrame.dataset.src);
  if (calendarDate) url.searchParams.set('show_date', calendarDate);
  calFallbackLink.href = url.href;
  if (forceReload || calFrame.getAttribute('src') !== url.href){
    calEmbed.classList.remove('is-ready');
    calFrame.src = url.href;
  }
}

calFrame.addEventListener('load', () => calEmbed.classList.add('is-ready'));
if ('ResizeObserver' in window) new ResizeObserver(() => calSyncView()).observe(calWindow);
else addEventListener('resize', () => calSyncView());
calZoom.addEventListener('click', () => {
  enlarged = !enlarged;
  calSyncView();
  if (enlarged) calWindow.scrollLeft = 0;
});
document.getElementById('cal-left').addEventListener('click', () => { calWindow.scrollLeft = 0; });
document.getElementById('cal-right').addEventListener('click', () => { calWindow.scrollLeft = calWindow.scrollWidth; });
calMonth.addEventListener('change', () => {
  calendarDate = calMonth.value;
  // Внутри виджета тоже есть стрелки. Повторный выбор месяца должен вернуть к нему.
  calMonth.selectedIndex = 0;
  enlarged = false;
  calSyncView(true);
});

const keepCalFocus = trapFocus(calEl);
let calTrigger;
function calOpen(e){
  calTrigger = e?.currentTarget || document.activeElement;
  if (e) e.preventDefault();
  calEl.classList.add('open');
  calendarMonths();
  enlarged = false;
  calSyncView();
  document.body.style.overflow = 'hidden';
  addEventListener('keydown', keepCalFocus);
  calEl.querySelector('.md-x').focus();
  window.trackGoal?.('calendar_open');
}
function calClose(){
  removeEventListener('keydown', keepCalFocus);
  calEl.classList.remove('open');
  calTrigger?.focus({preventScroll:true});
  document.body.style.overflow = '';
}
calEl.addEventListener('click', e => { if (e.target === calEl) calClose(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && calEl.classList.contains('open')) calClose(); });
document.querySelectorAll('[data-cal]').forEach(b => b.addEventListener('click', calOpen));

/* Карта Яндекса не получает данные до явного нажатия посетителя. */
document.getElementById('map-load')?.addEventListener('click', () => {
  const map = document.getElementById('venue-map');
  if (!map || map.querySelector('iframe')) return;
  const frame = document.createElement('iframe');
  frame.title = 'Карта: Малая Семёновская 5, строение 10';
  frame.loading = 'lazy';
  frame.allowFullscreen = true;
  frame.src = 'https://yandex.ru/map-widget/v1/?text=Москва%2C%20Малая%20Семёновская%205%20стр%2010&z=16';
  map.replaceChildren(frame);
  window.trackGoal?.('map_open');
});

/* ── окно реквизитов + удержание фокуса в модальных окнах ──────
   Пока окно открыто, Tab не уводит на страницу за ним. */
function trapFocus(box){
  const sel = 'a[href],button:not([disabled]),input,textarea,select,iframe,[tabindex]:not([tabindex="-1"])';
  return (e) => {
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll(sel)].filter(n => n.offsetParent !== null || n.tagName === 'IFRAME');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
}

(function(){
  const box = document.getElementById('reqModal');
  if (!box) return;
  const keep = trapFocus(box);
  let last = null;
  const open = () => {
    last = document.activeElement;
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    addEventListener('keydown', keep);
    setTimeout(() => box.querySelector('[data-md-close]')?.focus(), 60);
  };
  const close = () => {
    box.classList.remove('open');
    document.body.style.overflow = '';
    removeEventListener('keydown', keep);
    last?.focus();
  };
  document.getElementById('reqBtn')?.addEventListener('click', open);
  box.querySelectorAll('[data-md-close]').forEach(b => b.addEventListener('click', close));
  box.addEventListener('click', e => { if (e.target === box) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) close(); });
})();

/* ── форма заявки: маска, проверка, состояния ─────────────────── */
const LEAD_URL = 'api/lead.php';

function campaignSource(){
  if (!window.soldoutAnalyticsReady) return '';
  const params = new URLSearchParams(location.search);
  return ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
    .filter(key => params.get(key))
    .map(key => key + '=' + params.get(key).slice(0, 80))
    .join(' / ');
}

(function(){
  const form = document.querySelector('.form');
  if (!form) return;
  form.hidden = false;
  const tel  = form.querySelector('input[name="phone"]');
  const name = form.querySelector('input[name="name"]');
  const btn  = form.querySelector('button[type="submit"]');
  form.addEventListener('input', () => window.trackGoal?.('lead_start'), {once:true});
  const ok   = form.querySelector('input[type="checkbox"]');
  const consent = form.querySelector('.cons');
  const consentErr = form.querySelector('.consent-error');

  /* сообщения об ошибке рядом с полем */
  const errBox = (input) => {
    let e = input.parentElement.querySelector('.err');
    if (!e) {
      e = document.createElement('span');
      e.className = 'err';
      input.parentElement.appendChild(e);
    }
    return e;
  };
  const setErr = (input, text) => {
    errBox(input).textContent = text;
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
  };

  /* +7 (999) 123-45-67 */
  const mask = (v) => {
    let d = v.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ` (${d.slice(1, 4)}`;
    if (d.length >= 5) out += `) ${d.slice(4, 7)}`;
    if (d.length >= 8) out += `-${d.slice(7, 9)}`;
    if (d.length >= 10) out += `-${d.slice(9, 11)}`;
    return out;
  };
  tel?.addEventListener('focus', () => { if (!tel.value) tel.value = '+7 ('; });
  tel?.addEventListener('input', () => {
    const atEnd = tel.selectionStart === tel.value.length;
    tel.value = mask(tel.value);
    if (atEnd) tel.setSelectionRange(tel.value.length, tel.value.length);
  });

  const check = () => {
    let good = true;
    if (tel.value.replace(/\D/g, '').length !== 11) { setErr(tel, 'Введите номер полностью'); good = false; }
    else setErr(tel, '');
    if (ok && !ok.checked) {
      consent?.setAttribute('aria-invalid', 'true');
      if (consentErr) consentErr.textContent = 'Подтвердите согласие на обработку данных';
      good = false;
    } else {
      consent?.removeAttribute('aria-invalid');
      if (consentErr) consentErr.textContent = '';
    }
    return good;
  };

  ok?.addEventListener('change', () => {
    if (ok.checked) {
      consent?.removeAttribute('aria-invalid');
      if (consentErr) consentErr.textContent = '';
    }
  });

  form.removeAttribute('onsubmit');
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!check()) {
      const invalid = form.querySelector('input[aria-invalid="true"]') || (ok && !ok.checked ? ok : null);
      invalid?.focus();
      return;
    }

    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Отправляем…';

    try {
      const r = await fetch(LEAD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:  name.value.trim(),
          phone: tel.value,
          date: [requestedService, form.elements.date.value.trim()].filter(Boolean).join(' / '),
          estimate: requestSummary.hidden ? '' : estimate,
          campaign: campaignSource(),
          company: form.querySelector('input[name="company"]')?.value || '',
          consent: true,
          consent_version: '2026-09-08',
          consented_at: new Date().toISOString()
        })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) throw new Error(data.error || 'Не удалось отправить');

      const done = document.createElement('p');
      done.className = 'sent';
      done.setAttribute('role', 'status');
      done.textContent = 'Запрос получен. Менеджер свяжется с вами, чтобы уточнить детали.';
      window.trackGoal?.('lead_success');
      form.replaceChildren(done);
      done.tabIndex = -1;
      done.focus();
    } catch (err) {
      window.trackGoal?.('lead_error');
      // заявка не должна теряться: показываем запасной путь связи
      let box = form.querySelector('.fail');
      if (!box) {
        box = document.createElement('p');
        box.className = 'fail';
        box.setAttribute('role', 'alert');
        btn.insertAdjacentElement('afterend', box);
      }
      box.innerHTML = 'Не получилось отправить. Повторите попытку или напишите на ' +
        '<a href="mailto:soldout-loft@yandex.ru">soldout-loft@yandex.ru</a>, ' +
        'позвоните <a href="tel:+79853624558">+7 985 362-45-58</a> ' +
        'или в <a href="https://t.me/shipovegor" target="_blank" rel="noopener">Telegram</a>.';
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });
})();
