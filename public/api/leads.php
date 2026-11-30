<?php
/**
 * Kathiyawadi Village – lead capture + owner dashboard API (runs on Hostinger).
 *
 * Settings (database + owner login) live in kv-config.php, which sits OUTSIDE
 * public_html so it is never web-accessible and never in GitHub:
 *   domains/kathiyawadivillage.com/kv-config.php
 * See kv-config.example.php in the repository for the format.
 *
 * Actions (?action=...):
 *   create  POST  public   – save a booking/enquiry lead
 *   login   POST  public   – owner email + password -> session token
 *   list    GET   owner    – all leads, newest first
 *   status  POST  owner    – change a lead's status
 *   import  POST  owner    – bulk import leads (from a CSV export)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const STATUSES = ['new', 'contacted', 'confirmed', 'closed'];
const TOKEN_TTL = 12 * 3600;          // owner stays signed in for 12 hours
const MAX_LEADS_PER_HOUR = 30;        // per visitor IP
const MAX_LOGIN_ATTEMPTS = 10;        // per IP per 15 minutes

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

function load_config(): array
{
    $candidates = array_filter([
        getenv('KV_CONFIG') ?: null,                 // local testing only
        dirname(__DIR__, 2) . '/kv-config.php',      // next to public_html (Hostinger)
    ]);
    foreach ($candidates as $file) {
        if (is_file($file)) {
            $config = require $file;
            if (is_array($config)) {
                return $config;
            }
        }
    }
    fail(503, 'The lead system is not set up yet. Add kv-config.php on the server.');
}

function db(array $config): PDO
{
    static $pdo = null;
    if ($pdo) {
        return $pdo;
    }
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
        fail(503, 'Could not connect to the database. Check kv-config.php.');
    }

    $mysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    $tableOptions = $mysql ? ' DEFAULT CHARSET=utf8mb4' : '';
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
    )' . $tableOptions);
    $pdo->exec('CREATE TABLE IF NOT EXISTS kv_login_attempts (
        ip_hash VARCHAR(64) NOT NULL,
        attempted_at INTEGER NOT NULL
    )' . $tableOptions);
    return $pdo;
}

function is_mysql(PDO $pdo): bool
{
    return $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
}

function ip_hash(array $config): string
{
    $ip = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return hash('sha256', $ip . '|' . ($config['db_pass'] ?? '') . '|kv-ip');
}

function signing_key(array $config): string
{
    // Changing the owner password signs everyone out.
    return hash('sha256', ($config['owner_password'] ?? '') . '|' . ($config['db_pass'] ?? '') . '|kv-token', true);
}

function b64url(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function make_token(array $config, string $email): array
{
    $expires = time() + TOKEN_TTL;
    $payload = b64url(json_encode(['e' => $email, 'x' => $expires]));
    $signature = b64url(hash_hmac('sha256', $payload, signing_key($config), true));
    return ['token' => "$payload.$signature", 'expiresAt' => $expires * 1000, 'email' => $email];
}

function require_owner(array $config): void
{
    $token = $_SERVER['HTTP_X_KV_TOKEN'] ?? '';
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        fail(401, 'Please sign in to view leads.');
    }
    [$payload, $signature] = $parts;
    $expected = b64url(hash_hmac('sha256', $payload, signing_key($config), true));
    $data = json_decode((string) base64_decode(strtr($payload, '-_', '+/')), true);
    if (!hash_equals($expected, $signature) || !is_array($data) || ($data['x'] ?? 0) < time()) {
        fail(401, 'Your session expired. Please sign in again.');
    }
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
    if ($text === '') {
        return null;
    }
    return mb_substr($text, 0, $max);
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
    ];
}

function insert_lead(PDO $pdo, array $lead, string $ipHash): bool
{
    $verb = is_mysql($pdo) ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
    $stmt = $pdo->prepare("$verb INTO kv_leads
        (id, type, created_at, received_at, name, mobile, location, event_type, guests,
         booking_date, booking_time, budget, request, status, ip_hash)
        VALUES (:id, :type, :created_at, :received_at, :name, :mobile, :location, :event_type, :guests,
         :booking_date, :booking_time, :budget, :request, :status, :ip_hash)");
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
    ];
}

// ---------------------------------------------------------------------------

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$config = load_config();
$pdo = db($config);

switch ($action) {
    case 'create': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        $data = body();
        if (!empty($data['website'])) respond(200, ['ok' => true]); // honeypot: bots fill hidden fields
        $ipHash = ip_hash($config);
        $recent = $pdo->prepare('SELECT COUNT(*) FROM kv_leads WHERE ip_hash = ? AND received_at > ?');
        $recent->execute([$ipHash, time() - 3600]);
        if ((int) $recent->fetchColumn() >= MAX_LEADS_PER_HOUR) fail(429, 'Too many requests. Please try again later.');
        $lead = normalize_lead($data);
        if (!$lead) fail(422, 'Name, mobile number and enquiry type are required.');
        insert_lead($pdo, $lead, $ipHash);
        respond(201, ['ok' => true, 'id' => $lead['id']]);
    }

    case 'login': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        $ipHash = ip_hash($config);
        $pdo->prepare('DELETE FROM kv_login_attempts WHERE attempted_at < ?')->execute([time() - 900]);
        $count = $pdo->prepare('SELECT COUNT(*) FROM kv_login_attempts WHERE ip_hash = ?');
        $count->execute([$ipHash]);
        if ((int) $count->fetchColumn() >= MAX_LOGIN_ATTEMPTS) fail(429, 'Too many sign-in attempts. Wait 15 minutes and try again.');

        $data = body();
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        $ownerEmail = strtolower(trim((string) ($config['owner_email'] ?? '')));
        $ownerPassword = (string) ($config['owner_password'] ?? '');

        $ok = $ownerEmail !== '' && $ownerPassword !== ''
            && hash_equals($ownerEmail, $email)
            && hash_equals($ownerPassword, $password);
        if (!$ok) {
            $pdo->prepare('INSERT INTO kv_login_attempts (ip_hash, attempted_at) VALUES (?, ?)')->execute([$ipHash, time()]);
            fail(401, 'Incorrect email or password.');
        }
        $pdo->prepare('DELETE FROM kv_login_attempts WHERE ip_hash = ?')->execute([$ipHash]);
        respond(200, make_token($config, $ownerEmail));
    }

    case 'list': {
        require_owner($config);
        $rows = $pdo->query('SELECT * FROM kv_leads ORDER BY created_at DESC')->fetchAll();
        respond(200, ['leads' => array_map('to_client', $rows)]);
    }

    case 'status': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        require_owner($config);
        $data = body();
        $status = (string) ($data['status'] ?? '');
        if (!in_array($status, STATUSES, true)) fail(422, 'Unknown status.');
        $stmt = $pdo->prepare('UPDATE kv_leads SET status = ? WHERE id = ?');
        $stmt->execute([$status, (string) ($data['id'] ?? '')]);
        respond(200, ['ok' => true]);
    }

    case 'import': {
        if ($method !== 'POST') fail(405, 'Use POST.');
        require_owner($config);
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
