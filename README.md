# KKLM Enterprise LDA: website

Site estático (PT/EN) com loja de EPI de 590 produtos e um formulário de contacto em PHP.
Não precisa de servidor aplicacional: basta Apache com `mod_rewrite` e PHP 7.4+ para a pasta `api/`.

## Estrutura

| Pasta / ficheiro        | Conteúdo                                                                      |
| ----------------------- | ----------------------------------------------------------------------------- |
| `*.html`, `en/*.html`   | Páginas institucionais em português e inglês                                  |
| `loja/`                 | Loja: `index.html`, 14 categorias em `c/` e 590 produtos em `p/`              |
| `api/`                  | `contact.php` (formulário), `config.php`; ver `api/README.md`                 |
| `assets/css`, `assets/js` | Código-fonte formatado (editar aqui)                                        |
| `assets/dist`           | Bundles minificados com hash no nome (gerados, é o que as páginas carregam)   |
| `assets/img`, `assets/og` | Imagens em WebP e imagens Open Graph 1200×630 em JPG                         |
| `assets/loja`           | Imagens dos produtos (WebP + variantes `-360`) e `index.json` da pesquisa    |
| `assets/purek`          | Aplicação React da página PureK (bundle pronto, sem código-fonte)             |
| `scripts/`              | `build-assets.mjs` (build) e `check_site.py` (verificação)                    |

## Trabalhar no código

```bash
npm install          # uma vez
npm run build        # junta e minifica CSS/JS para assets/dist e atualiza as 634 páginas
npm run format       # Prettier em HTML, CSS, JS e JSON
npm run check        # verificação completa do site
```

Depois de alterar qualquer ficheiro em `assets/css` ou `assets/js`, corra `npm run build` e envie `assets/dist/`
e os HTML. O nome dos bundles inclui o hash do conteúdo, por isso o `.htaccess` pode guardá-los em cache durante
um ano sem risco de servir versões antigas.

### Bundles

| Bundle                  | Páginas                                              | Origem                                                       |
| ----------------------- | ---------------------------------------------------- | ------------------------------------------------------------ |
| `core.css` / `core.js`  | sobre, contactos, privacidade, dispensadores, 404    | fonts, tailwind, icons, site, premium, ux (+ JS de carrossel e vídeo) |
| `site.css`              | home, indústrias                                     | core + industries                                            |
| `shop.css` / `shop.js`  | loja, categorias, produtos                           | core + loja (+ `shop-en.js`, `loja.js`)                      |
| `purek.css`             | PureK                                                | core + `assets/purek/purek.css`                              |
| `events.css`            | eventos                                              | core + `events.css`                                          |

`assets/css/tailwind.css` é CSS já gerado (Tailwind 3.4, só as classes usadas). Se voltar a gerá-lo, mantenha o
cabeçalho de licença. `assets/css/icons.css` é um subconjunto do Font Awesome 7 Free com os 39 ícones em uso;
para usar um ícone novo, acrescente a regra `.fa-nome { --fa: "\codigo"; }` e inclua o glifo em
`assets/fonts/fa-*.woff2` (os ficheiros originais completos não estão no projeto).

## Imagens

- Todas as imagens do site estão em WebP. Exceções deliberadas: `og-kklm.jpg` e `assets/og/*.jpg` (pré-visualizações
  de partilha: o WhatsApp e algumas redes ainda lidam mal com WebP), `favicon.ico`, `favicon-32.png`, `icon-192.png`
  e `apple-touch-icon.png` (exigência do iOS).
- Fotografias grandes têm variantes `-480`, `-800` e `-1200` e o HTML usa `srcset`/`sizes`. As miniaturas da loja têm
  variante `-360`. Ao acrescentar uma imagem nova, defina sempre `width` e `height` (evita deslocamento de layout)
  e `loading="lazy"` (exceto na imagem principal do topo da página, que leva `fetchpriority="high"`).

## Loja

`loja/index.html` leva só os primeiros 24 cartões no DOM. Os restantes estão num `<template id="ljRest">` que o
`loja.js` importa quando o visitante pesquisa, filtra, ordena ou carrega em "Mostrar mais". As páginas de categoria
mantêm todos os produtos no HTML, porque são elas que dão aos motores de pesquisa as ligações para cada produto.

## Pontos a rever no conteúdo

- Produto `loja/p/rb-or-rd-kh-p-fr21-rb.html` ("Rb Or Rd Kh"): não tem imagem e o nome parece um registo de
  catálogo corrompido.
- Ortografia: o texto institucional usa «proteção», a loja usa «protecção» (nomes de categorias e URLs). Convém
  uniformizar numa só.
- Os produtos não têm preço, por isso o schema `Product` não inclui `offers` (o Google só mostra rich results de
  produto com preço ou avaliações).
- O formulário envia por `mail()`; para melhor entrega configure SPF/DKIM no domínio ou use SMTP (ver `api/README.md`).
