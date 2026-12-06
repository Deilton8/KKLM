/* Home: slider das categorias da loja (.sx).
   - A barra de progresso é uma animação CSS; quando termina, passa ao slide seguinte (pausar a animação pausa o slider).
   - Pausa com o cursor ou o foco por cima, com o separador oculto e fora do ecrã; começa pausado com «reduzir movimento».
   - Os botões-categoria (chips), as setas e o deslize no telemóvel mudam de slide. */
(function () {
    var root = document.querySelector('.sx');
    if (!root) return;
    var D = document, en = D.documentElement.lang === 'en',
        slides = [].slice.call(root.querySelectorAll('.sx__slide')),
        chips = [].slice.call(root.querySelectorAll('.sx__chip')),
        chipBox = root.querySelector('.sx__chips'),
        bar = root.querySelector('.sx__bar'), fill = bar && bar.firstElementChild,
        cnt = root.querySelector('.sx__count b'), view = root.querySelector('.sx__view'),
        bPrev = root.querySelector('.sx__prev'), bNext = root.querySelector('.sx__next'), bPause = root.querySelector('.sx__pause'),
        n = slides.length, cur = 0, hov = false, foc = false, off = false, x0 = null,
        user = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (n < 2) return;

    function sync() {
        root.classList.toggle('is-paused', user || hov || foc || off || D.hidden);
        if (bPause) {
            bPause.setAttribute('aria-label', user ? (en ? 'Resume slideshow' : 'Retomar apresentação') : (en ? 'Pause slideshow' : 'Pausar apresentação'));
            bPause.innerHTML = '<i class="fa-solid fa-' + (user ? 'play' : 'pause') + '"></i>';
        }
    }
    function restartBar() {
        bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run');
    }
    function show(k) {
        var old = cur;
        cur = (k + n) % n;
        slides.forEach(function (s, i) {
            s.classList.toggle('is-on', i === cur);
            s.classList.toggle('is-out', i === old && i !== cur);
            if (i !== cur && i !== old) s.classList.remove('is-out');
        });
        chips.forEach(function (c, i) {
            c.classList.toggle('is-on', i === cur);
            c.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
        });
        if (cnt) cnt.textContent = (cur + 1 < 10 ? '0' : '') + (cur + 1);
        /* mantém o chip ativo à vista na lista com deslocação horizontal (sem mexer na página) */
        if (chipBox && chipBox.scrollWidth > chipBox.clientWidth + 2) {
            var c = chips[cur], target = c.offsetLeft - (chipBox.clientWidth - c.offsetWidth) / 2;
            try { chipBox.scrollTo({ left: target, behavior: user ? 'auto' : 'smooth' }) } catch (_) { chipBox.scrollLeft = target }
        }
        restartBar();
    }

    if (fill) fill.addEventListener('animationend', function () { show(cur + 1) });
    chips.forEach(function (c, i) { c.addEventListener('click', function () { show(i) }) });
    if (bPrev) bPrev.addEventListener('click', function () { show(cur - 1) });
    if (bNext) bNext.addEventListener('click', function () { show(cur + 1) });
    if (bPause) bPause.addEventListener('click', function () { user = !user; sync() });

    root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hov = true; sync() } });
    root.addEventListener('pointerleave', function () { hov = false; sync() });
    root.addEventListener('focusin', function () { foc = true; sync() });
    root.addEventListener('focusout', function () { foc = false; sync() });
    D.addEventListener('visibilitychange', sync);
    if (view) {
        view.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX }, { passive: true });
        view.addEventListener('touchend', function (e) {
            if (x0 === null) return;
            var dx = e.changedTouches[0].clientX - x0; x0 = null;
            if (Math.abs(dx) > 45) show(cur + (dx < 0 ? 1 : -1));
        });
    }
    root.addEventListener('keydown', function (e) {
        if (e.target.closest && e.target.closest('input,textarea,select')) return;
        if (e.key === 'ArrowRight') { show(cur + 1) } else if (e.key === 'ArrowLeft') { show(cur - 1) }
    });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { off = !es[0].isIntersecting; sync() }, { threshold: .2 }).observe(root);
    }
    show(0); sync();
})();
