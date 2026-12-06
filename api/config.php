<?php
// Configuração da API do formulário (api/contact.php).
// Cada valor pode ser definido por variável de ambiente (KKLM_*) sem editar este ficheiro.
return [
    'to'          => getenv('KKLM_MAIL_TO')   ?: 'info@kklm.co.mz',      // destinatário dos pedidos
    'from'        => getenv('KKLM_MAIL_FROM') ?: 'no-reply@kklm.co.mz',  // remetente: use um endereço do próprio domínio
    'from_name'   => 'Website KKLM Enterprise',
    'mail'        => getenv('KKLM_MAIL_MODE') ?: 'mail',                 // 'mail' (função mail() do PHP) | 'smtp' | 'log' (só guarda; para testes)
    'smtp'        => [
        'host'   => getenv('KKLM_SMTP_HOST') ?: '',
        'port'   => (int)(getenv('KKLM_SMTP_PORT') ?: 587),
        'secure' => getenv('KKLM_SMTP_SECURE') ?: 'tls',                 // 'tls' (STARTTLS, porta 587) | 'ssl' (porta 465) | '' (sem cifra)
        'user'   => getenv('KKLM_SMTP_USER') ?: '',
        'pass'   => getenv('KKLM_SMTP_PASS') ?: '',
    ],
    'origins'     => [],      // origens extra autorizadas (CORS), ex.: 'https://www.kklm.co.mz'. O próprio domínio é sempre aceite.
    'rate_max'    => 5,       // pedidos válidos por IP ...
    'rate_window' => 600,     // ... em cada 600 s
    'max_body'    => 32768,   // tamanho máximo do pedido, em bytes
    'store'       => true,    // guarda cada pedido em api/storage/submissions-AAAA-MM.jsonl
    'trust_proxy' => false,   // true só se estiver atrás de um proxy/CDN de confiança (usa X-Forwarded-For)
    'timezone'    => 'Africa/Maputo',
];
