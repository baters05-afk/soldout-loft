'use strict';

(() => {
const isHome = document.body.classList.contains('home');
const dialog = document.createElement('dialog');
dialog.id = 'booking-popup';
dialog.setAttribute('aria-labelledby','request-title');
dialog.innerHTML = '<div class="popup-inner"><button class="md-x" type="button" aria-label="Закрыть форму" autofocus></button></div>';
document.body.append(dialog);
const inner = dialog.querySelector('.popup-inner');
if (!isHome) inner.append(document.getElementById('booking-template').content.cloneNode(true));
const contact = document.getElementById('contact');
const homeSlot = document.createComment('Форма заявки');
let opener;
function closeBooking(){
  if (!dialog.open) return;
  dialog.close();
  if (isHome) {
    homeSlot.replaceWith(contact);
    showRequest('');
  }
  opener?.focus({preventScroll:true});
}
dialog.querySelector('.md-x').addEventListener('click',closeBooking);
dialog.addEventListener('click', e => { if(e.target === dialog) closeBooking(); });
dialog.addEventListener('cancel', e => {
  e.preventDefault();
  if (dialog.querySelector('#cal.open')) calClose();
  else closeBooking();
});
contact.querySelector('a[href="#price"]')?.addEventListener('click',closeBooking);
for(const link of document.querySelectorAll('a[href]')){
  if (link.hash !== '#contact' || link.origin !== location.origin) continue;
  link.setAttribute('aria-haspopup','dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    if (dialog.open) return;
    opener = link.closest('#cal') ? document.querySelector('.calendar-link') : link;
    if (isHome){
      if (link.classList.contains('to-request')) includeEstimate = true;
      showRequest(link.dataset.request || '');
      const slot = contact.parentElement;
      slot.style.minHeight = slot.offsetHeight + 'px';
      contact.before(homeSlot);
      inner.append(contact);
      dialog.addEventListener('close', () => { slot.style.minHeight = ''; }, {once:true});
    }
    dialog.showModal();
    inner.scrollTop = 0;
    window.trackGoal?.('request_open',{type:link.dataset.request || 'Дата'});
  });
}

/* ── форма заявки: маска, проверка, состояния ─────────────────── */
const LEAD_URL = '/api/lead.php';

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
    if (!d) return '';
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
  // При вставке полного номера заменяем и прежний префикс, и выделенный фрагмент.
  tel?.addEventListener('paste', event => {
    const digits = event.clipboardData?.getData('text').replace(/\D/g, '');
    if (!digits || !/^(?:[78])?\d{10}$/.test(digits)) return;
    event.preventDefault();
    tel.value = digits.length === 10 ? '7' + digits : digits;
    tel.dispatchEvent(new Event('input', {bubbles:true}));
  });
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
          date: [isHome ? requestedService : document.querySelector("h1").textContent.trim(), form.elements.date.value.trim()].filter(Boolean).join(' / '),
          estimate: isHome && !requestSummary.hidden ? estimate : '',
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

})();
