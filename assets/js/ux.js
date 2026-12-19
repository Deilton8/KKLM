(function () {
  'use strict';
  var D = document,
    H = D.documentElement,
    EN = H.lang === 'en';
  if (!/(^|\.)kklm\.co\.mz$/i.test(location.hostname)) {
    var rb = D.createElement('meta');
    rb.name = 'robots';
    rb.content = 'noindex, nofollow';
    D.head.appendChild(rb);
  }
  [].forEach.call(D.querySelectorAll('input[type="tel"]'), function (i) {
    i.setAttribute('pattern', '[\\+\\(]?[0-9][0-9\\s\\(\\)\\.\\-]{6,19}');
    i.setAttribute('inputmode', 'tel');
    i.setAttribute(
      'title',
      EN
        ? 'Enter a valid phone number, e.g. +258 84 123 4567'
        : 'Introduza um número de telefone válido, por exemplo +258 84 123 4567'
    );
  });
  window.handleLead = function (e) {
    e.preventDefault();
    var f = e.target,
      K = window.KKLM || {},
      t = D.getElementById('toast');
    if (!f.checkValidity()) {
      f.reportValidity();
      return;
    }
    if (f.website && f.website.value) return;
    var d = new FormData(f);
    d.delete('website');
    var ref =
      'KKLM-' +
      new Date().toISOString().slice(2, 10).replace(/-/g, '') +
      '-' +
      Math.random().toString(36).slice(2, 6).toUpperCase();
    var body =
      Array.from(d.entries())
        .map(function (p) {
          return p[0] + ': ' + p[1];
        })
        .join('\n') +
      '\nRef: ' +
      ref;
    var u =
      'mailto:info@kklm.co.mz?subject=' +
      encodeURIComponent((f.dataset.subject || TX.subject) + ' [' + ref + ']') +
      '&body=' +
      encodeURIComponent(body);
    function say(h, p) {
      D.getElementById('toastH').textContent = h;
      D.getElementById('toastP').innerHTML = p;
      t.classList.remove('hidden');
      clearTimeout(window.toastT);
      window.toastT = setTimeout(function () {
        t.classList.add('hidden');
      }, 12e3);
    }
    var mail = '<a href="' + u + '" class="underline font-semibold">' + TX.openMail + '</a>';
    if (!K.formEndpoint) {
      say(TX.preparedH, TX.preparedP + mail + '.');
      try {
        window.open(u, '_blank');
      } catch (_) {}
      return;
    }
    var s = f.querySelector('button[type=submit]');
    if (s.disabled) return;
    s.disabled = true;
    s.setAttribute('aria-busy', 'true');
    d.append('_subject', f.dataset.subject || TX.subject);
    d.append('_page', location.href);
    d.append('_lang', H.lang || '');
    d.append('_ref', ref);
    var ac = 'AbortController' in window ? new AbortController() : null,
      to = setTimeout(function () {
        if (ac) ac.abort();
      }, 15e3);
    fetch(K.formEndpoint, {
      method: 'POST',
      body: d,
      headers: {
        Accept: 'application/json',
      },
      signal: ac ? ac.signal : undefined,
    })
      .then(function (r) {
        return r
          .json()
          .catch(function () {
            return null;
          })
          .then(function (j) {
            return {
              ok: r.ok,
              j: j,
            };
          });
      })
      .then(function (x) {
        if (!(x.ok && x.j && x.j.ok === true)) throw 0;
        f.reset();
        say(TX.sentH, TX.sentP + ' <b>Ref. ' + ref + '</b>');
      })
      .catch(function () {
        say(TX.failH, TX.failP + mail + '.');
      })
      .then(function () {
        clearTimeout(to);
        s.disabled = false;
        s.removeAttribute('aria-busy');
      });
  };
  D.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var sm = D.querySelector('.sm.open');
    if (!sm) return;
    var f = [].slice.call(sm.querySelectorAll('a[href],button:not([disabled])')).filter(function (x) {
      return x.offsetParent !== null || x === D.activeElement;
    });
    if (!f.length) return;
    var first = f[0],
      last = f[f.length - 1],
      a = D.activeElement;
    if (!sm.contains(a)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && a === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && a === last) {
      e.preventDefault();
      first.focus();
    }
  });
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-map-load]');
    if (!b) return;
    var w = b.closest('[data-map]'),
      fr = D.createElement('iframe');
    fr.title = w.getAttribute('data-title') || 'Mapa';
    fr.src = w.getAttribute('data-map');
    fr.className = 'block w-full h-80 sm:h-96 border-0';
    fr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    fr.allowFullscreen = true;
    w.replaceChildren(fr);
  });
  addEventListener('load', function () {
    setTimeout(function () {
      [].forEach.call(D.querySelectorAll('main [style*="opacity: 0"]'), function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) el.style.opacity = '';
      });
    }, 3500);
  });
})();
