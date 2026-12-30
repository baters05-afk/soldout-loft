'use strict';

/* cookie: выбор запоминается, баннер больше не показывается.
   Аналитику и прочие необязательные скрипты подключайте внутри ckApply('all'). */
const CK='soldout-cookie-v20260930';
const CK_VERSION='2026-09-30';
const METRIKA_ID = 108712577;
window.soldoutAnalyticsReady = false;

function loadMetrika(){
  if (!METRIKA_ID || window.soldoutAnalyticsReady) return;
  window.soldoutAnalyticsReady = true;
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
    // Сохраняем источник при переходе между форматами и калькулятором.
    const params = new URLSearchParams(location.search);
    const campaign = new URLSearchParams();
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']){
      if (params.get(key)) campaign.set(key, params.get(key).slice(0, 80));
    }
    if (campaign.toString()){
      document.querySelectorAll('a[href^="/#"],.event-links a,.crumbs a,.logo[href="/"]').forEach(link => {
        const url = new URL(link.href);
        if (url.origin !== location.origin) return;
        url.search = campaign.toString();
        link.href = url.href;
      });
    }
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
