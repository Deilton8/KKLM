(function () {
  'use strict';
  var D = document,
    H = D.documentElement,
    EN = H.lang === 'en',
    SB = H.getAttribute('data-base') || '';
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-shop-lang]');
    if (!a) return;
    e.preventDefault();
    try {
      localStorage.setItem('kklm_lang', a.getAttribute('data-shop-lang'));
    } catch (_) {}
    var u = new URL(location.href);
    u.searchParams.delete('lang');
    location.href = u.toString();
  });
  if (!EN) return;
  var T = {
    'Solicitar proposta': 'Request a proposal',
    Idioma: 'Language',
    'Lista de cotação': 'Quote list',
    'Abrir menu': 'Open menu',
    Migalhas: 'Breadcrumb',
    Início: 'Home',
    Loja: 'Shop',
    'Loja de EPI e segurança': 'PPE and safety shop',
    '590 produtos em 14 categorias. Monte a sua lista e peça cotação em poucos cliques.':
      '590 products in 14 categories. Build your list and request a quote in a few clicks.',
    'Pesquisar por produto, código ou marca': 'Search by product, code or brand',
    'Pesquisar na loja': 'Search the shop',
    'Explorar por categoria': 'Browse by category',
    'Todos os produtos': 'All products',
    Filtros: 'Filters',
    'Fechar filtros': 'Close filters',
    Categorias: 'Categories',
    Marca: 'Brand',
    Norma: 'Standard',
    'Limpar filtros': 'Clear filters',
    Ordenar: 'Sort',
    Catálogo: 'Catalogue',
    'Nome (A–Z)': 'Name (A–Z)',
    'Nome (Z–A)': 'Name (Z–A)',
    'Mostrar mais': 'Show more',
    'Não encontrámos produtos com estes critérios. Tente outra pesquisa ou':
      'We found no products for these criteria. Try another search or',
    'fale com a nossa equipa': 'talk to our team',
    'Protecção ocular': 'Eye protection',
    'Luvas de protecção': 'Protective gloves',
    'Calçado de segurança': 'Safety footwear',
    'Protecção respiratória': 'Respiratory protection',
    'Vestuário de alta visibilidade': 'High-visibility clothing',
    'Segurança de alturas': 'Work at height',
    'Vestuário de protecção': 'Protective clothing',
    'Protecção auditiva': 'Hearing protection',
    'Protecção geral': 'General protection',
    Sinalização: 'Signage',
    'Controle de derrame': 'Spill control',
    'Bafómetros e segurança': 'Breathalysers and safety',
    'Vestuário impermeável': 'Waterproof clothing',
    'Vestuário repelente a insectos': 'Insect-repellent clothing',
    'Uma empresa, todas as soluções': 'One company, all solutions',
    Rodapé: 'Footer',
    Empresa: 'Company',
    'Sobre nós': 'About us',
    'Nossas Indústrias': 'Our Industries',
    'Parceiros e clientes': 'Partners and clients',
    Eventos: 'Events',
    Contactos: 'Contact',
    Indústrias: 'Industries',
    'Petróleo e Gás': 'Oil and Gas',
    Mineração: 'Mining',
    'Transporte e Logística': 'Transport and Logistics',
    Construção: 'Construction',
    Consultoria: 'Consulting',
    Produtos: 'Products',
    'Dispensadores de água': 'Water dispensers',
    'Matola, Maputo, Moçambique': 'Matola, Maputo, Mozambique',
    '© 2025–2026 KKLM Enterprise LDA. Todos os direitos reservados.':
      '© 2025–2026 KKLM Enterprise LDA. All rights reserved.',
    'Aviso de privacidade': 'Privacy notice',
    'Pedido preparado': 'Request prepared',
    'Falta só enviar:': 'All that is left is to send it:',
    'abrir o e-mail': 'open the email',
    'Voltar ao topo': 'Back to top',
    'Navegação principal': 'Main navigation',
    Soluções: 'Solutions',
    'Catálogo EPI/EPC': 'PPE/CPE catalogue',
    'Tamanho / observações': 'Size / notes',
    '(opcional)': '(optional)',
    Menos: 'Less',
    Mais: 'More',
    Quantidade: 'Quantity',
    'Adicionar à lista de cotação': 'Add to quote list',
    'Pedir cotação por WhatsApp': 'Request a quote on WhatsApp',
    'Receba a cotação por WhatsApp ou e-mail': 'Receive your quote by WhatsApp or e-mail',
    'Junte vários produtos na mesma lista': 'Combine several products in the same list',
    Características: 'Features',
    'Normas e tamanhos': 'Standards and sizes',
    'Também pode interessar': 'You may also like',
    'Ver categoria': 'View category',
    Fechar: 'Close',
  };
  var RX = [
    [
      /^(\d+) produtos?$/,
      function (m) {
        return m[1] + (m[1] === '1' ? ' product' : ' products');
      },
    ],
    [/^Código: (.+)$/, 'Code: $1'],
    [/^Adicionar à lista de cotação: (.+)$/, 'Add to quote list: $1'],
    [/^Escolher opções: (.+)$/, 'Choose options: $1'],
  ];
  var PAGES = {
    'index.html': 'index.html',
    'sobre-nos.html': 'about-us.html',
    'industrias.html': 'industries.html',
    'purek.html': 'purek.html',
    'produto-dispensadores.html': 'product-dispensadores.html',
    'eventos.html': 'events.html',
    'contactos.html': 'contact.html',
    'privacidade.html': 'privacy.html',
    'industria-petroleo-gas.html': 'industry-oil-gas.html',
    'industria-mineracao.html': 'industry-mining.html',
    'industria-transporte-logistica.html': 'industry-transport-logistics.html',
    'industria-construcao.html': 'industry-construction.html',
    'industria-fmcg.html': 'industry-fmcg.html',
    'industria-consultoria.html': 'industry-consulting.html',
  };
  function tr(s) {
    var k = s.replace(/\s+/g, ' ').trim();
    if (!k) return null;
    if (T[k]) return T[k];
    for (var i = 0; i < RX.length; i++) {
      var m = k.match(RX[i][0]);
      if (m) return typeof RX[i][1] === 'function' ? RX[i][1](m) : k.replace(RX[i][0], RX[i][1]);
    }
    return null;
  }
  var SKIP = 'script,style,article.lj-card,.lj-spec,.lj-lead,.lj-pd h1,.lj-codes + p';
  function text(root) {
    var w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, null),
      n,
      list = [];
    while ((n = w.nextNode())) {
      if (n.parentElement && !n.parentElement.closest(SKIP)) list.push(n);
    }
    list.forEach(function (n) {
      var t = tr(n.nodeValue);
      if (t) {
        var r = n.nodeValue;
        n.nodeValue = r.match(/^\s*/)[0] + t + r.match(/\s*$/)[0];
      }
    });
  }
  function attrs(root) {
    [].forEach.call(root.querySelectorAll('[placeholder],[aria-label],[title]'), function (el) {
      ['placeholder', 'aria-label', 'title'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v) {
          var t = tr(v);
          if (t) el.setAttribute(a, t);
        }
      });
    });
  }
  function links(root) {
    [].forEach.call(root.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href');
      if (!h || /^(https?:|mailto:|tel:|#)/.test(h) || h.indexOf('loja/') > -1 || a.hasAttribute('data-shop-lang'))
        return;
      var m = h.match(/^((?:\.\.\/)*)([^#?\/]+)([#?].*)?$/);
      if (!m || !PAGES[m[2]]) return;
      a.setAttribute('href', SB + 'en/' + PAGES[m[2]] + (m[3] || ''));
    });
  }
  function run(root) {
    text(root);
    attrs(root);
    links(root);
  }
  function init() {
    var nav = D.querySelector('.lang');
    if (nav)
      nav.innerHTML =
        '<a href="' +
        SB +
        'index.html" hreflang="pt" lang="pt" data-shop-lang="pt" aria-label="Português">PT</a><span class="lang-on" aria-current="true">EN</span>';
    /* títulos que o site.js já partiu em palavras (animação): traduz o texto completo */ [].forEach.call(
      D.querySelectorAll('main h1,main h2'),
      function (h) {
        var t = h.querySelector('.sw') && tr(h.textContent);
        if (t) h.textContent = t;
      }
    );
    run(D.body);
    var main = D.querySelector('main');
    if (main && !D.querySelector('.lj-langbar')) {
      var b = D.createElement('div');
      b.className = 'lj-langbar';
      b.setAttribute('role', 'note');
      b.innerHTML =
        '<span>Shop interface in English. Product names and descriptions are in Portuguese. <a href="' +
        SB +
        'en/contact.html#contact">Our team can help in English</a>.</span><button type="button" data-shop-lang="pt">Voltar ao português</button>';
      main.insertBefore(b, main.firstChild);
    }
    /* conteúdo que o loja.js e o site.js acrescentam depois */ new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) {
          if (n.nodeType === 1 && !n.closest('.lj-card')) run(n);
        });
      });
    }).observe(D.body, {
      childList: true,
      subtree: true,
    });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init);
  else init();
})();
