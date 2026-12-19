#!/usr/bin/env python3
"""Verificação do site KKLM. Uso (a partir da raiz): python3 scripts/check_site.py

Controla: ligações e ficheiros locais, sitemap, canonical e hreflang, título/descrição únicos, meta robots,
Open Graph, Twitter Cards, JSON-LD válido, dimensões e alt das imagens, bundles em assets/dist e privacidade
nos formulários. Termina com código 1 se encontrar falhas.
"""
import glob
import json
import os
import posixpath
import re
import sys
from urllib.parse import unquote, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = 'https://kklm.co.mz'
fails = []


def fail(kind, where, what):
    fails.append((kind, where, what))


def to_file(path):
    p = posixpath.normpath(unquote(path)).lstrip('/')
    for c in (p, p + '.html', posixpath.join(p, 'index.html')):
        if os.path.isfile(os.path.join(ROOT, c)):
            return c
    return None


def attrs(tag):
    out = {}
    body = re.sub(r'\s+', ' ', tag)
    body = body.split(' ', 1)[1] if ' ' in body else ''
    for m in re.finditer(r'([^\s"\'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'>]+)))?', body):
        out[m.group(1)] = next((g for g in m.groups()[1:] if g is not None), '')
    return out


def meta(head, key):
    for t in re.findall(r'<meta\b[^>]*>', head, re.S):
        a = attrs(t)
        if a.get('property') == key or a.get('name') == key:
            return a.get('content')
    return None


def links(head, rel):
    return [a for a in (attrs(t) for t in re.findall(r'<link\b[^>]*>', head, re.S)) if a.get('rel') == rel]


pages = sorted(p for p in glob.glob(ROOT + '/**/*.html', recursive=True) if '/node_modules/' not in p)
print('páginas HTML:', len(pages))

sm = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
locs = re.findall(r'<loc>([^<]+)</loc>', sm)
print('endereços no sitemap:', len(locs))
if len(locs) != len(set(locs)):
    fail('sitemap', 'sitemap.xml', 'endereços repetidos')
smset = set()
for u in locs:
    pth = urlparse(u).path
    smset.add(pth.rstrip('/') or '/')
    if not u.startswith(DOMAIN):
        fail('sitemap', u, 'domínio inesperado')
    if not (pth in ('', '/') or to_file(pth)):
        fail('sitemap', u, 'sem ficheiro correspondente')

titles, descs = {}, {}
for f in pages:
    rel = os.path.relpath(f, ROOT)
    d = posixpath.dirname(rel)
    h = open(f, encoding='utf-8').read()
    head = h[: h.find('</head>')]

    for m in re.finditer(r'(?:href|src|poster)\s*=\s*"([^"]+)"', h):
        u = m.group(1)
        if re.match(r'(https?:|mailto:|tel:|data:|//|#|javascript:|sms:|whatsapp:)', u):
            continue
        path = urlparse(u).path
        if path:
            tgt = posixpath.normpath(posixpath.join(d, path))
            if not (os.path.isfile(os.path.join(ROOT, tgt)) or to_file(tgt)):
                fail('ligação', rel, u)
    for m in re.finditer(r'srcset\s*=\s*"([^"]+)"', h):
        for part in m.group(1).split(','):
            u = part.strip().split(' ')[0]
            if u and not os.path.isfile(os.path.join(ROOT, posixpath.normpath(posixpath.join(d, u)))):
                fail('imagem', rel, 'srcset: ' + u)

    for t in re.findall(r'<img\b[^>]*>', h, re.S):
        a = attrs(t)
        if 'alt' not in a:
            fail('imagem', rel, 'sem alt: ' + a.get('src', '?'))
        if not a.get('width', '').isdigit() or not a.get('height', '').isdigit():
            fail('imagem', rel, 'sem width/height: ' + a.get('src', '?'))
        if re.search(r'\.(jpe?g|png)$', a.get('src', '')):
            fail('imagem', rel, 'não está em WebP: ' + a['src'])

    for u in re.findall(r'assets/dist/[^"\']+', head):
        if not os.path.isfile(os.path.join(ROOT, u)):
            fail('bundle', rel, 'em falta: ' + u)

    if rel == '404.html':
        continue

    m = re.search(r'<title>(.*?)</title>', head, re.S)
    title = m.group(1).strip() if m else ''
    desc = meta(head, 'description') or ''
    if not title:
        fail('seo', rel, 'sem título')
    if not 50 <= len(desc) <= 170:
        fail('seo', rel, 'descrição com %d caracteres' % len(desc))
    titles.setdefault(title, []).append(rel)
    descs.setdefault(desc, []).append(rel)
    if not (meta(head, 'robots') or '').startswith('index'):
        fail('seo', rel, 'meta robots em falta')

    canon = links(head, 'canonical')
    if not canon:
        fail('seo', rel, 'sem canonical')
        continue
    curl = canon[0]['href']
    cp = urlparse(curl).path.rstrip('/') or '/'
    if not to_file(cp) and cp != '/':
        fail('seo', rel, 'canonical sem ficheiro: ' + curl)
    if cp not in smset:
        fail('seo', rel, 'canonical fora do sitemap: ' + cp)
    for a in links(head, 'alternate'):
        if a.get('hreflang') in ('pt', 'en'):
            hp = urlparse(a['href']).path
            t = to_file(hp) if hp not in ('', '/') else 'index.html'
            if not t:
                fail('hreflang', rel, 'alternativa sem ficheiro: ' + a['href'])
            elif t != rel:
                back = open(os.path.join(ROOT, t), encoding='utf-8').read()
                if curl not in back:
                    fail('hreflang', rel, 'não é recíproco com ' + t)

    for k in ('og:title', 'og:description', 'og:url', 'og:type', 'og:locale', 'og:site_name', 'og:image',
              'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:card', 'twitter:title',
              'twitter:description', 'twitter:image'):
        if not meta(head, k):
            fail('open graph', rel, 'falta ' + k)
    if meta(head, 'og:url') != curl:
        fail('open graph', rel, 'og:url diferente do canonical')
    img = meta(head, 'og:image') or ''
    if img.startswith(DOMAIN) and not os.path.isfile(os.path.join(ROOT, img[len(DOMAIN) + 1:])):
        fail('open graph', rel, 'og:image sem ficheiro: ' + img)

    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', head, re.S)
    if not blocks:
        fail('schema', rel, 'sem JSON-LD')
    for b in blocks:
        try:
            data = json.loads(b)
            if data.get('@context') != 'https://schema.org' or not data.get('@graph'):
                fail('schema', rel, '@context/@graph em falta')
        except ValueError as e:
            fail('schema', rel, 'JSON inválido: %s' % e)

    if 'onsubmit="handleLead' in h and 'priv-note' not in h:
        fail('privacidade', rel, 'formulário sem aviso')
    if '<div class="ft-u">' in h and not re.search(r'privacidade\.html|privacy\.html', h):
        fail('privacidade', rel, 'rodapé sem ligação ao aviso')

for kind, group in (('título repetido', titles), ('descrição repetida', descs)):
    for text, where in group.items():
        if len(where) > 1:
            fail('seo', ', '.join(where[:3]), kind)

by = {}
for k, w, x in fails:
    by.setdefault(k, []).append((w, x))
for k, v in by.items():
    print('\n[%s] %d' % (k, len(v)))
    for w, x in v[:15]:
        print('  ', w, '->', x)
    if len(v) > 15:
        print('   … +%d' % (len(v) - 15))
print('\nRESULTADO:', 'FALHAS: %d' % len(fails) if fails else 'tudo OK')
sys.exit(1 if fails else 0)
