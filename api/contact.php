<?php
/**
 * KKLM Enterprise LDA – API do formulário de contacto / pedido de proposta.
 *
 *   POST /api/contact.php   multipart/form-data, application/x-www-form-urlencoded ou JSON
 *   GET  /api/contact.php   estado do serviço
 *
 * Resposta JSON: { "ok": true } ou { "ok": false, "error": "...", "errors": { "campo": "..." } }
 * Estados: 200 ok · 400 pedido inválido · 403 origem não autorizada · 405 método · 413 pedido grande
 *          422 validação · 429 demasiados pedidos · 502 falha no envio do e-mail
 * Requisitos: PHP 7.4+ (a extensão mbstring é recomendada; sem ela são usadas alternativas simples). Configuração em config.php (ver README.md).
 */
declare(strict_types=1);

$C = require __DIR__ . '/config.php';
date_default_timezone_set($C['timezone']);

// Alternativas mínimas caso o alojamento não tenha a extensão mbstring (evita erro 500).
if (!function_exists('mb_internal_encoding')) {
    function mb_internal_encoding($e = null) { return true; }
    function mb_convert_encoding($s, $to = 'UTF-8', $from = 'UTF-8') {
        $r = @iconv('UTF-8', 'UTF-8//IGNORE', (string)$s);
        return $r === false ? '' : $r;
    }
    function mb_substr($s, $start, $len = null, $enc = null) {
        $a = preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return implode('', array_slice($a, $start, $len));
    }
    function mb_strlen($s, $enc = null) { return count(preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY) ?: []); }
    function mb_strtolower($s, $enc = null) { return strtolower((string)$s); }
    function mb_encode_mimeheader($s, $cs = 'UTF-8', $tr = 'B', $nl = "\r\n") {
        if ($s === '' || !preg_match('/[^\x20-\x7e]/', (string)$s)) return (string)$s;
        $out = []; $chunk = '';
        foreach (preg_split('//u', (string)$s, -1, PREG_SPLIT_NO_EMPTY) as $ch) {
            if (strlen($chunk . $ch) > 36) { $out[] = '=?UTF-8?B?' . base64_encode($chunk) . '?='; $chunk = ''; }
            $chunk .= $ch;
        }
        if ($chunk !== '') $out[] = '=?UTF-8?B?' . base64_encode($chunk) . '?=';
        return implode($nl . ' ', $out);
    }
}
mb_internal_encoding('UTF-8');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function reply(int $code, array $data = [], array $headers = []): void
{
    http_response_code($code);
    foreach ($headers as $h) header($h);
    if ($code !== 204) echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function clean($v, int $max, bool $multi = false): string
{
    if (!is_scalar($v)) return '';
    $v = mb_convert_encoding((string)$v, 'UTF-8', 'UTF-8');                       // descarta UTF-8 inválido
    $v = (string)preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v);     // remove caracteres de controlo
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = $multi ? (string)preg_replace("/\n{3,}/", "\n\n", $v) : (string)preg_replace('/\s+/u', ' ', $v);
    return mb_substr(trim($v), 0, $max);
}

function canon(string $k): string
{
    $k = strtr(mb_strtolower(trim($k), 'UTF-8'), ['á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'é' => 'e', 'ê' => 'e', 'í' => 'i', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ú' => 'u', 'ç' => 'c']);
    return trim((string)preg_replace('/[^a-z]+/', ' ', $k));
}

function client_ip(array $C): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    if (!empty($C['trust_proxy']) && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $p = trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
        if (filter_var($p, FILTER_VALIDATE_IP)) $ip = $p;
    }
    return $ip;
}

/** Limite de pedidos por IP (ficheiro por IP, com bloqueio). Devolve 0 se permitido, ou os segundos de espera. */
function rate_wait(array $C, string $ip): int
{
    $dir = __DIR__ . '/storage/rate';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $h = @fopen($dir . '/' . hash('sha256', $ip) . '.json', 'c+');
    if (!$h) return 0;
    flock($h, LOCK_EX);
    $now = time();
    $a = json_decode((string)stream_get_contents($h), true);
    $a = is_array($a) ? array_values(array_filter($a, fn($t) => is_int($t) && $t > $now - $C['rate_window'])) : [];
    $wait = 0;
    if (count($a) >= $C['rate_max']) $wait = max(1, $a[0] + $C['rate_window'] - $now);
    else { $a[] = $now; ftruncate($h, 0); rewind($h); fwrite($h, json_encode($a)); }
    flock($h, LOCK_UN);
    fclose($h);
    return $wait;
}

function addr(string $name, string $email): string
{
    $name = trim(str_replace(['"', '<', '>', "\r", "\n"], '', $name));
    return ($name !== '' ? mb_encode_mimeheader($name, 'UTF-8', 'B', "\r\n") . ' ' : '') . '<' . $email . '>';
}

function smtp_send(array $s, string $from, string $to, string $head, string $body): bool
{
    $fp = @stream_socket_client(($s['secure'] === 'ssl' ? 'ssl://' : '') . $s['host'] . ':' . (int)$s['port'], $en, $es, 10);
    if (!$fp) return false;
    stream_set_timeout($fp, 10);
    $read = function () use ($fp): string {
        $r = '';
        while (($l = fgets($fp, 515)) !== false) { $r .= $l; if (isset($l[3]) && $l[3] === ' ') break; }
        return $r;
    };
    $say = function (string $c, string $ok) use ($fp, $read): bool {
        if ($c !== '') fwrite($fp, $c . "\r\n");
        return strpos($read(), $ok) === 0;
    };
    $host = $_SERVER['SERVER_NAME'] ?? 'localhost';
    $ok = $say('', '220') && $say('EHLO ' . $host, '250');
    if ($ok && $s['secure'] === 'tls') {
        $ok = $say('STARTTLS', '220') && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) && $say('EHLO ' . $host, '250');
    }
    if ($ok && $s['user'] !== '') {
        $ok = $say('AUTH LOGIN', '334') && $say(base64_encode($s['user']), '334') && $say(base64_encode($s['pass']), '235');
    }
    $ok = $ok && $say('MAIL FROM:<' . $from . '>', '250') && $say('RCPT TO:<' . $to . '>', '250') && $say('DATA', '354');
    if ($ok) {
        fwrite($fp, $head . "\r\n\r\n" . preg_replace('/^\./m', '..', $body) . "\r\n.\r\n");
        $ok = strpos($read(), '250') === 0;
    }
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $ok;
}

// ---- Pedido -----------------------------------------------------------------------------------
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $oh = (string)parse_url($origin, PHP_URL_HOST);
    $sh = preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''));
    if ($oh !== $sh && !in_array($origin, $C['origins'], true)) reply(403, ['ok' => false, 'error' => 'origin_not_allowed']);
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
if ($method === 'OPTIONS') reply(204, [], ['Access-Control-Allow-Methods: POST, GET, OPTIONS', 'Access-Control-Allow-Headers: Content-Type, Accept', 'Access-Control-Max-Age: 600']);
if ($method === 'GET') reply(200, ['ok' => true, 'service' => 'kklm-contact']);
if ($method !== 'POST') reply(405, ['ok' => false, 'error' => 'method_not_allowed'], ['Allow: GET, POST, OPTIONS']);

if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $C['max_body']) reply(413, ['ok' => false, 'error' => 'payload_too_large']);
if (strpos(strtolower((string)($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json') !== false) {
    $in = json_decode((string)file_get_contents('php://input', false, null, 0, $C['max_body'] + 1), true);
    if (!is_array($in)) reply(400, ['ok' => false, 'error' => 'invalid_json']);
} else {
    $in = $_POST;
}

// armadilha anti-robôs: campo escondido que um utilizador real nunca preenche
if (trim((string)($in['website'] ?? '')) !== '' || trim((string)($in['_hp'] ?? '')) !== '') reply(200, ['ok' => true]);

$map = ['nome' => 'name', 'name' => 'name', 'nome completo' => 'name', 'full name' => 'name',
        'telefone' => 'phone', 'phone' => 'phone', 'telemovel' => 'phone',
        'e mail' => 'email', 'email' => 'email',
        'empresa' => 'company', 'company' => 'company', 'empresa ou instituicao' => 'company',
        'servico' => 'service', 'service' => 'service', 'servico ou produto' => 'service',
        'descricao' => 'message', 'description' => 'message', 'mensagem' => 'message', 'message' => 'message'];
$max = ['name' => 120, 'phone' => 40, 'email' => 160, 'company' => 160, 'service' => 120, 'message' => 4000];
$f = ['name' => '', 'phone' => '', 'email' => '', 'company' => '', 'service' => '', 'message' => ''];
$extra = [];
foreach ($in as $k => $v) {
    $k = (string)$k;
    if ($k !== '' && $k[0] === '_') continue;
    $c = $map[canon($k)] ?? null;
    if ($c !== null) { if ($f[$c] === '') $f[$c] = clean($v, $max[$c], $c === 'message'); }
    elseif (count($extra) < 15 && ($e = clean($v, 500, true)) !== '') $extra[clean($k, 60)] = $e;
}

$err = [];
if (mb_strlen($f['name']) < 2) $err['name'] = 'required';
if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) $err['email'] = 'invalid';
if ($f['phone'] !== '' && !preg_match('/^[0-9+()\-.\s]{6,30}$/', $f['phone'])) $err['phone'] = 'invalid';
if (preg_match_all('~https?://|www\.~i', $f['message'] . ' ' . $f['company']) > 3) $err['message'] = 'links';
if ($err) reply(422, ['ok' => false, 'error' => 'validation', 'errors' => $err]);

$ip = client_ip($C);
if (($w = rate_wait($C, $ip)) > 0) reply(429, ['ok' => false, 'error' => 'rate_limited', 'retry_after' => $w], ['Retry-After: ' . $w]);

$subject = clean($in['_subject'] ?? '', 120) ?: 'Novo pedido através do website';
$page = clean($in['_page'] ?? '', 300);
if (!filter_var($page, FILTER_VALIDATE_URL)) $page = '';
$lang = preg_match('/^[a-z]{2}/i', clean($in['_lang'] ?? '', 10), $m) ? strtolower($m[0]) : '';

$lines = ['Nome: ' . $f['name'], 'Telefone: ' . ($f['phone'] ?: '—'), 'E-mail: ' . $f['email'], 'Empresa: ' . ($f['company'] ?: '—'), 'Serviço ou produto: ' . ($f['service'] ?: '—')];
foreach ($extra as $k => $v) $lines[] = $k . ': ' . $v;
$body = "Pedido recebido através do website da KKLM Enterprise LDA.\n\n" . implode("\n", $lines)
    . "\n\nDescrição:\n" . ($f['message'] ?: '—')
    . "\n\n--\nPágina: " . ($page ?: '—') . ($lang ? " ($lang)" : '') . "\nIP: $ip\nData: " . date('Y-m-d H:i:s T') . "\n";

$sent = false;
$mode = (string)$C['mail'];
if ($mode === 'log') {
    $sent = true;
} else {
    $subjectLine = '[Website KKLM] ' . $subject . ' – ' . $f['name'];
    $head = implode("\r\n", ['Date: ' . date('r'), 'From: ' . addr($C['from_name'], $C['from']), 'To: <' . $C['to'] . '>', 'Reply-To: ' . addr($f['name'], $f['email']),
        'Subject: ' . mb_encode_mimeheader($subjectLine, 'UTF-8', 'B', "\r\n"), 'Message-ID: <' . bin2hex(random_bytes(8)) . '@' . preg_replace('/^.*@/', '', $C['from']) . '>',
        'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit', 'X-Mailer: KKLM-API/1.0']);
    $crlf = str_replace("\n", "\r\n", $body);
    if ($mode === 'smtp') {
        $sent = smtp_send($C['smtp'], $C['from'], $C['to'], $head, $crlf);
    } else {
        $extraHead = preg_replace('/^(To|Subject): .*\r\n/mi', '', $head . "\r\n");
        $params = preg_match('/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+$/', $C['from']) ? '-f' . $C['from'] : '';
        $sent = @mail($C['to'], mb_encode_mimeheader($subjectLine, 'UTF-8', 'B', "\r\n"), $crlf, trim((string)$extraHead), $params);
    }
}

if (!empty($C['store'])) {
    $dir = __DIR__ . '/storage';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    @file_put_contents($dir . '/submissions-' . date('Y-m') . '.jsonl', json_encode(
        ['t' => date('c'), 'ip' => $ip, 'ua' => clean($_SERVER['HTTP_USER_AGENT'] ?? '', 200), 'page' => $page, 'lang' => $lang, 'subject' => $subject, 'mail' => $mode === 'log' ? 'log' : $sent, 'fields' => $f, 'extra' => $extra],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX);
}

if (!$sent) {
    error_log('[kklm-contact] falha no envio de e-mail (' . $mode . ') para ' . $C['to']);
    reply(502, ['ok' => false, 'error' => 'mail_failed']);
}
reply(200, ['ok' => true]);
