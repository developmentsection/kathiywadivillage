<?php
/**
 * Kathiyawadi Village – lead capture + owner dashboard API (runs on Hostinger).
 *
 * Zero-setup by default: leads are stored in a SQLite database file that this
 * script creates OUTSIDE public_html (domains/kathiyawadivillage.com/kv-data/),
 * so it is never web-accessible and Git deploys never touch it.
 *
 * The owner account is created once from /lead-dashboard using the one-time
 * setup code (only its SHA-256 hash is stored here). After that, the setup
 * action is permanently disabled.
 *
 * Optional: to use a MySQL database instead, place kv-config.php next to
 * public_html (see kv-config.example.php).
 *
 * Actions (?action=...):
 *   setup_status GET   public  – does the owner account still need creating?
 *   setup        POST  public  – one-time: setup code + email + password
 *   create       POST  public  – save a booking/enquiry lead
 *   login        POST  public  – owner email + password -> session token
 *   list         GET   owner   – all leads, newest first
 *   status       POST  owner   – change a lead's status
 *   import       POST  owner   – bulk import leads (from a CSV export)
 *   event        POST  public  – log a page view or click (call, WhatsApp, email, directions)
 *   stats        GET   owner   – visits, clicks and leads per source (?days=7|30|90|0)
 *   public_config GET  public  – Meta Pixel ID for the website (no secrets)
 *   tracking     GET/POST owner – Meta Pixel ID + Conversions API token settings
 *
 * Every lead also stores where the visitor came from (ad, campaign, Google...).
 * If a Meta Pixel ID and Conversions API token are saved in the dashboard, each
 * new lead is also sent to Meta from the server (same event ID as the browser
 * pixel, so Meta counts it once).
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const SETUP_CODE_SHA256 = 'f428520009d5c50c06c8430333f42dc9880b423d93d3f91ef7db9c1c7514886c';
const STATUSES = ['new', 'contacted', 'confirmed', 'closed'];
const TOKEN_TTL = 12 * 3600;          // owner stays signed in for 12 hours
const MAX_LEADS_PER_HOUR = 30;        // per visitor IP
const MAX_LOGIN_ATTEMPTS = 10;        // per IP per 15 minutes
const MIN_PASSWORD_LENGTH = 10;
const MAX_EVENTS_PER_HOUR = 400;      // page views + clicks per visitor IP
const EVENT_NAMES = ['page_view', 'call_click', 'whatsapp_click', 'email_click', 'directions_click', 'lead'];
const META_GRAPH_VERSION = 'v26.0';
const SCHEMA_VERSION = '3';

function respond(int $code, array $body): never
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(int $code, string $message): never
{
    respond($code, ['error' => $message]);
}

function data_dir(): string
{
    // public_html/api/leads.php -> domains/kathiyawadivillage.com/kv-data
    return getenv('KV_DATA_DIR') ?: dirname(__DIR__, 2) . '/kv-data';
}

function load_config(): array
{
    $file = getenv('KV_CONFIG') ?: dirname(__DIR__, 2) . '/kv-config.php';
    if (is_file($file)) {
        $config = require $file;
        if (is_array($config)) {
            return $config;
        }
    }
    $dir = data_dir();
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) {
        error_log("KV leads: cannot create $dir");
        fail(503, 'The lead system could not create its data folder on the server.');
    }
    if (!is_file("$dir/.htaccess")) {
        @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
    }
    return ['dsn' => "sqlite:$dir/leads.sqlite"];
}

function db(array $config): PDO
{
    $dsn = $config['dsn'] ?? sprintf(
        'mysql:host=%s;dbname=%s;charset=utf8mb4',
        $config['db_host'] ?? 'localhost',
        $config['db_name'] ?? ''
    );
    try {
        $pdo = new PDO($dsn, $config['db_user'] ?? null, $config['db_pass'] ?? null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (PDOException $e) {
        error_log('KV leads DB connection failed: ' . $e->getMessage());
        fail(503, 'Could not open the lead database on the server.');
    }

    $mysql = is_mysql($pdo);
    if (!$mysql) {
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
    }
    $opts = $mysql ? ' DEFAULT CHARSET=utf8mb4' : '';
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv_leads (
        id VARCHAR(64) PRIMARY KEY,
        type VARCHAR(60) NOT NULL,
        created_at VARCHAR(40) NOT NULL,
        received_at INTEGER NOT NULL,
        name VARCHAR(160) NOT NULL,
        mobile VARCHAR(40) NOT NULL,
        location VARCHAR(160),
        event_type VARCHAR(80),
        guests VARCHAR(20),
        booking_date VARCHAR(20),
        booking_time VARCHAR(20),
        budget VARCHAR(60),
        request TEXT,
        status VARCHAR(20) NOT NULL,
        ip_hash VARCHAR(64)
    )' . $opts);
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv_login_attempts (
        ip_hash VARCHAR(64) NOT NULL,
        attempted_at INTEGER NOT NULL
    )' . $opts);
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv_settings (
        name VARCHAR(40) PRIMARY KEY,
        value TEXT NOT NULL
    )' . $opts);
    if (setting($pdo, 'schema_version') !== SCHEMA_VERSION) {
        upgrade_schema($pdo, $opts);
        set_setting($pdo, 'schema_version', SCHEMA_VERSION);
    }
    return $pdo;
}

/** v2: lead source columns + the visits/clicks table. Safe to run more than once. */
function upgrade_schema(PDO $pdo, string $opts): void
{
    $columns = is_mysql($pdo)
        ? array_column($pdo->query('SHOW COLUMNS FROM kv_leads')->fetchAll(), 'Field')
        : array_column($pdo->query('PRAGMA table_info(kv_leads)')->fetchAll(), 'name');
    if (!in_array('source', $columns, true)) {
        $pdo->exec('ALTER TABLE kv_leads ADD COLUMN source VARCHAR(160)');
    }
    if (!in_array('attribution', $columns, true)) {
        $pdo->exec('ALTER TABLE kv_leads ADD COLUMN attribution TEXT');
    }
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv_events (
        id VARCHAR(40) PRIMARY KEY,
        name VARCHAR(40) NOT NULL,
        created_at INTEGER NOT NULL,
        path VARCHAR(200),
        source VARCHAR(160),
        campaign VARCHAR(160),
        detail VARCHAR(160),
        visitor VARCHAR(40),
        ip_hash VARCHAR(64)
    )' . $opts);
    $hasIndex = is_mysql($pdo)
        ? (bool) $pdo->query("SHOW INDEX FROM kv_events WHERE Key_name = 'kv_events_time'")->fetch()
        : false;
    if (!$hasIndex) {
        $pdo->exec('CREATE INDEX ' . (is_mysql($pdo) ? '' : 'IF NOT EXISTS ') . 'kv_events_time ON kv_events (created_at)');
    }
    // v3: remove the developer's live test visit (31 Dec 2026) from the visits report
    $pdo->exec("DELETE FROM kv_events WHERE source = 'claude_test'");
}

function is_mysql(PDO $pdo): bool
{
    return $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
}

function setting(PDO $pdo, string $name): ?string
{
    $stmt = $pdo->prepare('SELECT value FROM kv_settings WHERE name = ?');
    $stmt->execute([$name]);
    $value = $stmt->fetchColumn();
    return $value === false ? null : (string) $value;
}

function set_setting(PDO $pdo, string $name, string $value): void
{
    $sql = is_mysql($pdo)
        ? 'INSERT INTO kv_settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)'
        : 'INSERT INTO kv_settings (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value';
    $pdo->prepare($sql)->execute([$name, $value]);
}

function secret(PDO $pdo): string
{
    $secret = setting($pdo, 'secret');
    if (!$secret) {
        $secret = bin2hex(random_bytes(32));
        set_setting($pdo, 'secret', $secret);
    }
    return $secret;
}

/** Owner credentials: kv-config.php (if it sets them) or the one-time setup. */
function owner(array $config, PDO $pdo): ?array
{
    if (!empty($config['owner_email']) && !empty($config['owner_password'])) {
        return ['email' => strtolower(trim($config['owner_email'])), 'plain' => (string) $config['owner_password']];
    }
    $email = setting($pdo, 'owner_email');
    $hash = setting($pdo, 'owner_password_hash');
    return $email && $hash ? ['email' => $email, 'hash' => $hash] : null;
}

function password_matches(array $owner, string $password): bool
{
    return isset($owner['hash'])
        ? password_verify($password, $owner['hash'])
        : hash_equals($owner['plain'], $password);
}

function ip_hash(PDO $pdo): string
{
    $ip = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return hash('sha256', $ip . '|' . secret($pdo));
}

function signing_key(array $owner, PDO $pdo): string
{
    // Changing the owner password signs everyone out.
    return hash('sha256', secret($pdo) . '|' . ($owner['hash'] ?? $owner['plain']), true);
}

function b64url(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function make_token(array $owner, PDO $pdo): array
{
    $expires = time() + TOKEN_TTL;
    $payload = b64url(json_encode(['e' => $owner['email'], 'x' => $expires]));
    $signature = b64url(hash_hmac('sha256', $payload, signing_key($owner, $pdo), true));
    return ['token' => "$payload.$signature", 'expiresAt' => $expires * 1000, 'email' => $owner['email']];
}

function require_owner(array $config, PDO $pdo): void
{
    $owner = owner($config, $pdo);
    $parts = explode('.', $_SERVER['HTTP_X_KV_TOKEN'] ?? '');
    if (!$owner || count($parts) !== 2) {
        fail(401, 'Please sign in to view leads.');
    }
    [$payload, $signature] = $parts;
    $expected = b64url(hash_hmac('sha256', $payload, signing_key($owner, $pdo), true));
    $data = json_decode((string) base64_decode(strtr($payload, '-_', '+/')), true);
    if (!hash_equals($expected, $signature) || !is_array($data) || ($data['x'] ?? 0) < time()) {
        fail(401, 'Your session expired. Please sign in again.');
    }
}

function too_many_attempts(PDO $pdo, string $ipHash): bool
{
    $pdo->prepare('DELETE FROM kv_login_attempts WHERE attempted_at < ?')->execute([time() - 900]);
    $count = $pdo->prepare('SELECT COUNT(*) FROM kv_login_attempts WHERE ip_hash = ?');
    $count->execute([$ipHash]);
    return (int) $count->fetchColumn() >= MAX_LOGIN_ATTEMPTS;
}

function record_attempt(PDO $pdo, string $ipHash): void
{
    $pdo->prepare('INSERT INTO kv_login_attempts (ip_hash, attempted_at) VALUES (?, ?)')->execute([$ipHash, time()]);
}

function body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if (strlen($raw) > 2_000_000) {
        fail(413, 'Request too large.');
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function clean($value, int $max): ?string
{
    if ($value === null) {
        return null;
    }
    $text = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $value) ?? '');
    return $text === '' ? null : mb_substr($text, 0, $max);
}

function normalize_lead(array $in): ?array
{
    $id = clean($in['id'] ?? null, 64);
    if (!$id || !preg_match('/^[A-Za-z0-9_-]+$/', $id)) {
        $id = 'KV-' . (int) (microtime(true) * 1000) . '-' . bin2hex(random_bytes(3));
    }
    $name = clean($in['name'] ?? null, 160);
    $mobile = clean($in['mobile'] ?? null, 40);
    $type = clean($in['type'] ?? null, 60);
    if (!$name || !$mobile || !$type) {
        return null;
    }
    $created = clean($in['createdAt'] ?? null, 40);
    if (!$created || strtotime($created) === false) {
        $created = gmdate('Y-m-d\TH:i:s.v\Z');
    }
    $status = clean($in['status'] ?? null, 20) ?? 'new';
    return [
        'id' => $id,
        'type' => $type,
        'created_at' => $created,
        'name' => $name,
        'mobile' => $mobile,
        'location' => clean($in['location'] ?? null, 160),
        'event_type' => clean($in['eventType'] ?? null, 80),
        'guests' => clean($in['guests'] ?? null, 20),
        'booking_date' => clean($in['date'] ?? null, 20),
        'booking_time' => clean($in['time'] ?? null, 20),
        'budget' => clean($in['budget'] ?? null, 60),
        'request' => clean($in['request'] ?? null, 2000),
        'status' => in_array($status, STATUSES, true) ? $status : 'new',
        'source' => clean($in['source'] ?? null, 160),
        'attribution' => clean_attribution($in['attribution'] ?? null),
    ];
}

const ATTRIBUTION_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'landing', 'referrer', 'at'];

function clean_attribution($in): ?string
{
    if (is_string($in)) {
        $in = json_decode($in, true);
    }
    if (!is_array($in)) {
        return null;
    }
    $out = [];
    foreach (ATTRIBUTION_KEYS as $key) {
        $value = clean(is_scalar($in[$key] ?? null) ? $in[$key] : null, 300);
        if ($value !== null) {
            $out[$key] = $value;
        }
    }
    return $out ? json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null;
}

function insert_lead(PDO $pdo, array $lead, string $ipHash): bool
{
    $verb = is_mysql($pdo) ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
    $stmt = $pdo->prepare("$verb INTO kv_leads
        (id, type, created_at, received_at, name, mobile, location, event_type, guests,
         booking_date, booking_time, budget, request, status, source, attribution, ip_hash)
        VALUES (:id, :type, :created_at, :received_at, :name, :mobile, :location, :event_type, :guests,
         :booking_date, :booking_time, :budget, :request, :status, :source, :attribution, :ip_hash)");
    $stmt->execute($lead + ['received_at' => time(), 'ip_hash' => $ipHash]);
    return $stmt->rowCount() > 0;
}

function to_client(array $row): array
{
    return [
        'id' => $row['id'],
        'type' => $row['type'],
        'createdAt' => $row['created_at'],
        'name' => $row['name'],
        'mobile' => $row['mobile'],
        'location' => $row['location'] ?? '',
        'eventType' => $row['event_type'] ?? '',
        'guests' => $row['guests'] ?? '',
        'date' => $row['booking_date'] ?? '',
        'time' => $row['booking_time'] ?? '',
        'budget' => $row['budget'] ?? '',
        'request' => $row['request'] ?? '',
        'status' => $row['status'] ?: 'new',
        'source' => $row['source'] ?? '',
        'attribution' => json_decode((string) ($row['attribution'] ?? ''), true) ?: new stdClass(),
    ];
}

/** Send the JSON answer to the visitor now, then keep running (for the Meta call). */
function respond_and_continue(int $code, array $body): void
{
    http_response_code($code);
    $json = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    header('Content-Length: ' . strlen($json));
    header('Connection: close');
    echo $json;
    if (function_exists('litespeed_finish_request')) {
        litespeed_finish_request();
    } elseif (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
    } else {
        @ob_flush();
        flush();
    }
    ignore_user_abort(true);
}

function sha(?string $value): ?string
{
    return $value === null || $value === '' ? null : hash('sha256', $value);
}

/** Meta Conversions API: tell Meta about a new lead (deduplicated with the browser pixel by event_id). */
function send_meta_lead(PDO $pdo, array $lead, array $data): void
{
    $pixel = setting($pdo, 'meta_pixel_id');
    $token = setting($pdo, 'meta_capi_token');
    if (!$pixel || !$token || !function_exists('curl_init')) {
        return;
    }
    $digits = preg_replace('/\D/', '', $lead['mobile']);
    if (strlen($digits) === 10) {
        $digits = '91' . $digits;          // Indian mobile without country code
    }
    $first = strtolower(trim(explode(' ', $lead['name'])[0] ?? ''));
    $city = preg_replace('/[^a-z]/', '', strtolower((string) ($lead['location'] ?? '')));
    $userData = array_filter([
        'ph' => [sha($digits)],
        'fn' => $first !== '' ? [sha($first)] : null,
        'ct' => $city !== '' && strlen($city) < 40 ? [sha($city)] : null,
        'country' => str_starts_with($digits, '91') ? [sha('in')] : null,
        'client_ip_address' => $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? null,
        'client_user_agent' => substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 400) ?: null,
        'fbc' => clean($data['fbc'] ?? null, 300),
        'fbp' => clean($data['fbp'] ?? null, 120),
    ]);
    $event = [
        'event_name' => 'Lead',
        'event_time' => time(),
        'event_id' => $lead['id'],
        'action_source' => 'website',
        'event_source_url' => clean($data['pageUrl'] ?? null, 500) ?? 'https://www.kathiyawadivillage.com/',
        'user_data' => $userData,
        'custom_data' => ['content_name' => $lead['type'], 'content_category' => $lead['type'] . ' enquiry'],
    ];
    $payload = ['data' => [$event]];
    $testCode = setting($pdo, 'meta_test_code');
    if ($testCode) {
        $payload['test_event_code'] = $testCode;
    }
    $endpoint = getenv('KV_META_ENDPOINT') ?: 'https://graph.facebook.com/' . META_GRAPH_VERSION;   // override only for local tests
    $ch = curl_init($endpoint . '/' . rawurlencode($pixel) . '/events?access_token=' . rawurlencode($token));
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 8,
    ]);
    $answer = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = $answer === false ? curl_error($ch) : '';
    curl_close($ch);
    $message = $status === 200 ? 'ok' : ($error ?: (json_decode((string) $answer, true)['error']['message'] ?? "HTTP $status"));
    set_setting($pdo, 'meta_capi_last', json_encode(['at' => gmdate('c'), 'ok' => $status === 200, 'message' => mb_substr((string) $message, 0, 300)]));
}

function log_event(PDO $pdo, string $name, array $in, string $ipHash): void
{
    $pdo->prepare('INSERT INTO kv_events (id, name, created_at, path, source, campaign, detail, visitor, ip_hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')->execute([
        bin2hex(random_bytes(10)),
        $name,
        time(),
        clean($in['path'] ?? null, 200),
        clean($in['source'] ?? null, 160) ?? 'Direct / unknown',
        clean($in['campaign'] ?? null, 160),
        clean($in['detail'] ?? null, 160),
        clean($in['visitor'] ?? null, 40),
        $ipHash,
    ]);
}

// ---------------------------------------------------------------------------

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$config = load_config();
$pdo = db($config);

switch ($action) {
    case 'setup_status': {
        respond(200, ['needsSetup' => owner($config, $pdo) === null]);
    }

    case 'setup': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        if (owner($config, $pdo) !== null) fail(409, 'The owner account already exists. Please sign in.');
        $ipHash = ip_hash($pdo);
        if (too_many_attempts($pdo, $ipHash)) fail(429, 'Too many attempts. Wait 15 minutes and try again.');

        $data = body();
        $code = strtoupper(trim((string) ($data['code'] ?? '')));
        if (!hash_equals(SETUP_CODE_SHA256, hash('sha256', $code))) {
            record_attempt($pdo, $ipHash);
            fail(401, 'That setup code is not correct.');
        }
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Enter a valid email address.');
        if (mb_strlen($password) < MIN_PASSWORD_LENGTH) fail(422, 'Choose a password of at least ' . MIN_PASSWORD_LENGTH . ' characters.');

        set_setting($pdo, 'owner_email', $email);
        set_setting($pdo, 'owner_password_hash', password_hash($password, PASSWORD_DEFAULT));
        respond(201, make_token(owner($config, $pdo), $pdo));
    }

    case 'create': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        $data = body();
        if (!empty($data['website'])) respond(200, ['ok' => true]); // honeypot: bots fill hidden fields
        $ipHash = ip_hash($pdo);
        $recent = $pdo->prepare('SELECT COUNT(*) FROM kv_leads WHERE ip_hash = ? AND received_at > ?');
        $recent->execute([$ipHash, time() - 3600]);
        if ((int) $recent->fetchColumn() >= MAX_LEADS_PER_HOUR) fail(429, 'Too many requests. Please try again later.');
        $lead = normalize_lead($data);
        if (!$lead) fail(422, 'Name, mobile number and enquiry type are required.');
        $isNew = insert_lead($pdo, $lead, $ipHash);
        if ($isNew) {
            $attribution = json_decode((string) $lead['attribution'], true) ?: [];
            log_event($pdo, 'lead', [
                'path' => $data['pagePath'] ?? null,
                'source' => $lead['source'],
                'campaign' => $attribution['utm_campaign'] ?? null,
                'detail' => $lead['type'],
                'visitor' => $data['visitor'] ?? null,
            ], $ipHash);
        }
        respond_and_continue(201, ['ok' => true, 'id' => $lead['id']]);
        if ($isNew) {
            try {
                send_meta_lead($pdo, $lead, $data);
            } catch (Throwable $e) {
                error_log('KV leads: Meta send failed: ' . $e->getMessage());
            }
        }
        exit;
    }

    case 'event': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        $data = body();
        $name = (string) ($data['name'] ?? '');
        if (!in_array($name, EVENT_NAMES, true) || $name === 'lead') fail(422, 'Unknown event.');
        $ipHash = ip_hash($pdo);
        $recent = $pdo->prepare('SELECT COUNT(*) FROM kv_events WHERE ip_hash = ? AND created_at > ?');
        $recent->execute([$ipHash, time() - 3600]);
        if ((int) $recent->fetchColumn() >= MAX_EVENTS_PER_HOUR) respond(200, ['ok' => true]);
        log_event($pdo, $name, $data, $ipHash);
        if (random_int(1, 500) === 1) {
            $pdo->prepare('DELETE FROM kv_events WHERE created_at < ?')->execute([time() - 400 * 86400]);
        }
        respond(200, ['ok' => true]);
    }

    case 'stats': {
        require_owner($config, $pdo);
        $days = max(0, min(400, (int) ($_GET['days'] ?? 30)));
        $since = $days ? time() - $days * 86400 : 0;
        $stmt = $pdo->prepare('SELECT source, name, COUNT(*) AS total, COUNT(DISTINCT visitor) AS visitors,
                SUM(CASE WHEN path = ? THEN 1 ELSE 0 END) AS franchise_views
            FROM kv_events WHERE created_at >= ? GROUP BY source, name');
        $stmt->execute(['/franchise', $since]);
        $campaigns = $pdo->prepare('SELECT source, campaign, name, COUNT(*) AS total FROM kv_events
            WHERE created_at >= ? AND campaign IS NOT NULL GROUP BY source, campaign, name');
        $campaigns->execute([$since]);
        respond(200, ['days' => $days, 'rows' => $stmt->fetchAll(), 'campaigns' => $campaigns->fetchAll()]);
    }

    case 'public_config': {
        header('Cache-Control: public, max-age=300');
        respond(200, ['pixelId' => setting($pdo, 'meta_pixel_id') ?? '']);
    }

    case 'tracking': {
        require_owner($config, $pdo);
        if ($method === 'POST') {
            $data = body();
            $pixel = preg_replace('/\D/', '', (string) ($data['pixelId'] ?? ''));
            if ($pixel !== '' && (strlen($pixel) < 10 || strlen($pixel) > 20)) fail(422, 'The Pixel (dataset) ID should be 15-16 digits.');
            set_setting($pdo, 'meta_pixel_id', $pixel);
            $token = trim((string) ($data['token'] ?? ''));
            if (!empty($data['clearToken'])) {
                set_setting($pdo, 'meta_capi_token', '');
            } elseif ($token !== '') {
                if (strlen($token) < 50 || preg_match('/\s/', $token)) fail(422, 'That does not look like a Conversions API access token.');
                set_setting($pdo, 'meta_capi_token', $token);
            }
            set_setting($pdo, 'meta_test_code', preg_replace('/[^A-Za-z0-9]/', '', (string) ($data['testCode'] ?? '')));
        }
        respond(200, [
            'pixelId' => setting($pdo, 'meta_pixel_id') ?? '',
            'hasToken' => (bool) setting($pdo, 'meta_capi_token'),
            'testCode' => setting($pdo, 'meta_test_code') ?? '',
            'last' => json_decode((string) setting($pdo, 'meta_capi_last'), true),
        ]);
    }

    case 'login': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        $owner = owner($config, $pdo);
        if (!$owner) fail(409, 'The owner account has not been created yet.');
        $ipHash = ip_hash($pdo);
        if (too_many_attempts($pdo, $ipHash)) fail(429, 'Too many sign-in attempts. Wait 15 minutes and try again.');

        $data = body();
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        if (!hash_equals($owner['email'], $email) || !password_matches($owner, $password)) {
            record_attempt($pdo, $ipHash);
            fail(401, 'Incorrect email or password.');
        }
        $pdo->prepare('DELETE FROM kv_login_attempts WHERE ip_hash = ?')->execute([$ipHash]);
        respond(200, make_token($owner, $pdo));
    }

    case 'list': {
        require_owner($config, $pdo);
        $rows = $pdo->query('SELECT * FROM kv_leads ORDER BY created_at DESC')->fetchAll();
        respond(200, ['leads' => array_map('to_client', $rows)]);
    }

    case 'status': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        require_owner($config, $pdo);
        $data = body();
        $status = (string) ($data['status'] ?? '');
        if (!in_array($status, STATUSES, true)) fail(422, 'Unknown status.');
        $pdo->prepare('UPDATE kv_leads SET status = ? WHERE id = ?')->execute([$status, (string) ($data['id'] ?? '')]);
        respond(200, ['ok' => true]);
    }

    case 'import': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        require_owner($config, $pdo);
        $leads = body()['leads'] ?? null;
        if (!is_array($leads) || count($leads) > 20000) fail(422, 'Send up to 20,000 leads at a time.');
        $added = 0;
        $skipped = 0;
        $pdo->beginTransaction();
        foreach ($leads as $item) {
            $lead = is_array($item) ? normalize_lead($item) : null;
            if ($lead && insert_lead($pdo, $lead, 'import')) {
                $added++;
            } else {
                $skipped++;
            }
        }
        $pdo->commit();
        respond(200, ['ok' => true, 'added' => $added, 'skipped' => $skipped]);
    }

    default:
        fail(404, 'Unknown action.');
}
