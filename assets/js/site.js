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
const captions = ['Банкет', 'Лекция', 'Свободная планировка'];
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

/* Один сбор за аренду независимо от тарифа и количества часов. */
const rates = document.querySelector('.rates');
const hours = document.querySelector('#hours');
const [less, more] = document.querySelectorAll('.stepper button');
const cleaning = Number(document.querySelector('#cleaning').dataset.cost);
const rubles = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
let estimate = '';
let requestedService = '';
const updateQuote = (change = 0, userAction = false) => {
  const rate = rates.querySelector(':checked');
  const minimum = Number(rate.dataset.min);
  const maximum = Number(rate.dataset.max);
  const count = change ? Number(hours.value) + change : minimum;
  const rent = count * Number(rate.value);
  hours.value = count;
  less.disabled = count <= minimum;
  more.disabled = count >= maximum;
  document.querySelector('#duration').textContent = 'Аренда за ' + count + ' ч';
  document.querySelector('#rent').textContent = rubles(rent);
  document.querySelector('#total').textContent = rubles(rent + cleaning);
  if (userAction) {
    estimate = rate.closest('label').querySelector('b').textContent + ', ' + count + ' ч, с клинингом ' + rubles(rent + cleaning);
    trackGoal('price_calculated', {rate:rate.value, hours:count});
  }
};
updateQuote();
document.querySelector('#hours-row').hidden = false;
document.querySelector('.quote').hidden = false;
rates.addEventListener('change', () => updateQuote(0, true));
less.addEventListener('click', () => updateQuote(-1, true));
more.addEventListener('click', () => updateQuote(1, true));
document.querySelectorAll('a[href="#contact"]').forEach(link => {
  link.addEventListener('click', () => {
    requestedService = link.dataset.request || '';
    const title = document.querySelector('#contact h2');
    title.textContent = requestedService || 'Проверить дату';
    const submit = document.querySelector('#request button[type="submit"]');
    if (submit && !submit.disabled) submit.textContent = requestedService ? 'Отправить запрос' : 'Проверить дату и получить расчёт';
  });
});

/* просмотр фото: клик по карточке галереи открывает снимок целиком */
const lbEl = document.getElementById('lb');
const lbImg = document.getElementById('lb-img');
const shots = [...document.querySelectorAll('.gal figure')].map(f => ({
  src: f.querySelector('img').getAttribute('src'),
  alt: f.querySelector('img').alt,
  cap: (f.querySelector('figcaption') || {}).textContent || ''
}));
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
  lbEl.classList.add('open');
  document.body.style.overflow='hidden';
  trackGoal('gallery_open', {image:i + 1});
}
function lbClose(){ lbEl.classList.remove('open'); document.body.style.overflow=''; }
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
const calMobile = matchMedia('(max-width:640px)');

function calViewUrl(){
  return calMobile.matches && calFrame?.dataset.srcMobile
    ? calFrame.dataset.srcMobile
    : calFrame?.dataset.src;
}

function calSyncView(){
  if (!calFrame) return;
  const url = calViewUrl();
  if (calFallbackLink && url) calFallbackLink.href = url;
  if (calFrame.dataset.loaded === 'true' && url && calFrame.getAttribute('src') !== url){
    calEmbed?.classList.remove('is-ready');
    calFrame.src = url;
  }
}

function calLoad(){
  if (!calFrame || calFrame.dataset.loaded === 'true') return;
  calFrame.dataset.loaded = 'true';
  calSyncView();
}

calFrame?.addEventListener('load', () => calEmbed?.classList.add('is-ready'));
if (calMobile.addEventListener) calMobile.addEventListener('change', calSyncView);
else calMobile.addListener(calSyncView);
calSyncView();

const keepCalFocus = trapFocus(calEl);
let calTrigger;
function calOpen(e){
  calTrigger = e?.currentTarget || document.activeElement;
  if (e) e.preventDefault();
  calLoad();
  calEl.classList.add('open');
  document.body.style.overflow = 'hidden';
  addEventListener('keydown', keepCalFocus);
  calEl.querySelector('.md-x').focus();
  trackGoal('calendar_open');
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

/* cookie: выбор запоминается, баннер больше не показывается.
   Аналитику и прочие необязательные скрипты подключайте внутри ckApply('all'). */
const CK='soldout-cookie-v20260930';
const CK_VERSION='2026-09-30';
const METRIKA_ID = 108712577;
let metrikaReady = false;

function loadMetrika(){
  if (!METRIKA_ID || metrikaReady) return;
  metrikaReady = true;
  window.ym = window.ym || function(){ (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = Date.now();
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}`;
  document.head.appendChild(s);
  window.ym(METRIKA_ID, 'init', {
    ssr:true,
    webvisor:true,
    clickmap:true,
    ecommerce:'dataLayer',
    referrer:document.referrer,
    url:location.href,
    trackLinks:true,
    accurateTrackBounce:true
  });
}

function trackGoal(name, params){
  if (!METRIKA_ID || typeof window.ym !== 'function') return;
  window.ym(METRIKA_ID, 'reachGoal', name, params || {});
}

function ckSet(v){
  try{ localStorage.setItem(CK,JSON.stringify({value:v,version:CK_VERSION,chosenAt:new Date().toISOString()})); }catch(e){}
  document.getElementById('ck').classList.remove('show');
  ckApply(v);
}
function ckApply(v){
  if (v === 'all') {
    loadMetrika();
  }
}
(function(){
  let v=null;
  try{
    const saved=JSON.parse(localStorage.getItem(CK) || 'null');
    if (saved?.version === CK_VERSION) v=saved.value;
  }catch(e){}
  if (v) { ckApply(v); return; }
  document.getElementById('ck').classList.add('show');
})();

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
  trackGoal('map_open');
});

document.addEventListener('click', e => {
  const link = e.target.closest('a,button');
  if (!link) return;
  const href = link.getAttribute('href') || '';
  const explicit = link.dataset.goal;
  if (explicit) trackGoal(explicit);
  else if (href.startsWith('https://t.me/')) trackGoal('telegram_click');
  else if (href.startsWith('tel:')) trackGoal('phone_click');
  else if (href === '#price') trackGoal('price_click');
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
  if (!metrikaReady) return '';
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
  form.addEventListener('input', () => trackGoal('lead_start'), {once:true});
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
          date: [requestedService, form.elements.date.value.trim(), estimate && !requestedService ? 'Пример расчёта: ' + estimate : ''].filter(Boolean).join(' / '),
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
      done.textContent = 'Запрос получен. Менеджер проверит дату и свяжется с вами.';
      trackGoal('lead_success');
      form.replaceChildren(done);
      done.tabIndex = -1;
      done.focus();
    } catch (err) {
      trackGoal('lead_error');
      // заявка не должна теряться: показываем запасной путь связи
      let box = form.querySelector('.fail');
      if (!box) {
        box = document.createElement('p');
        box.className = 'fail';
        box.setAttribute('role', 'alert');
        btn.insertAdjacentElement('afterend', box);
      }
      box.innerHTML = 'Не получилось отправить. Напишите на ' +
        '<a href="mailto:soldout-loft@yandex.ru">soldout-loft@yandex.ru</a>, ' +
        'позвоните <a href="tel:+79853624558">+7 985 362-45-58</a> ' +
        'или в <a href="https://t.me/shipovegor" target="_blank" rel="noopener">Telegram</a>.';
      btn.disabled = false;
      btn.textContent = originalText;
    }
  });
})();
