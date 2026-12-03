# API do formulário (PHP)

Recebe os pedidos do formulário de contacto / proposta (`contactos.html` e `en/contact.html`), valida-os, envia-os por e-mail e guarda uma cópia.

- **Endpoint:** `POST /api/contact.php` (multipart, `application/x-www-form-urlencoded` ou JSON). `GET` devolve o estado do serviço.
- **Requisitos:** PHP 7.4+ (a extensão `mbstring` é recomendada; se faltar, a API usa alternativas simples). Em Apache, a pasta `api/` já traz `.htaccess` (bloqueia `config.php` e `storage/`).
- **Ligação ao site:** `assets/js/data.js` → `formEndpoint` aponta para `/api/contact.php`. Com `""` o formulário volta a abrir o e-mail do utilizador. Se a API falhar, o site mostra a mensagem de erro com a ligação de e-mail como alternativa.

## Configuração (`api/config.php`)

| Chave | O que faz |
| --- | --- |
| `to` / `from` / `from_name` | Destinatário (`info@kklm.co.mz`) e remetente. Use um remetente do próprio domínio. |
| `mail` | `mail` (função `mail()` do PHP), `smtp` (preencher `smtp`) ou `log` (só guarda; para testes). |
| `smtp` | `host`, `port`, `secure` (`tls` porta 587 · `ssl` porta 465), `user`, `pass`. |
| `rate_max` / `rate_window` | Limite por IP (por omissão 5 pedidos em 10 minutos). |
| `origins` | Origens extra autorizadas (CORS). O próprio domínio é sempre aceite. |
| `store` | Guarda cada pedido em `api/storage/submissions-AAAA-MM.jsonl`. |

Todas as chaves de e-mail e SMTP podem ser definidas por variáveis de ambiente (`KKLM_MAIL_TO`, `KKLM_MAIL_FROM`, `KKLM_MAIL_MODE`, `KKLM_SMTP_HOST`, `KKLM_SMTP_PORT`, `KKLM_SMTP_SECURE`, `KKLM_SMTP_USER`, `KKLM_SMTP_PASS`), para não guardar palavras-passe no ficheiro.

## Instalação

1. Copie a pasta `api/` para o servidor, ao lado de `index.html`.
2. Dê permissão de escrita ao servidor web em `api/storage/`.
3. Ajuste `api/config.php` (ou as variáveis de ambiente). Se o `mail()` do alojamento não entregar mensagens, use `smtp`.
4. Teste: `curl -X POST https://SEU-DOMINIO/api/contact.php -F "Nome=Teste" -F "Telefone=+258841234567" -F "E-mail=teste@example.com"` deve devolver `{"ok":true}`.

## Proteções

Só aceita o próprio domínio · limite de tamanho (32 KB) · limite de pedidos por IP · campo-armadilha `website` · validação de nome, e-mail e telefone · remoção de caracteres de controlo (sem injeção de cabeçalhos) · máximo de 3 ligações na mensagem · `Reply-To` com o e-mail do visitante.

## Respostas

`200` ok · `400` pedido inválido · `403` origem não autorizada · `405` método · `413` pedido demasiado grande · `422` validação (`errors` indica os campos) · `429` demasiados pedidos (`Retry-After`) · `502` falha no envio do e-mail (o pedido fica guardado em `storage/`).
