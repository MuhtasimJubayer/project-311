<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

// Note: Change `codmobile_users` below to `codm_user_db` if that is your DB name in phpMyAdmin
$users_table = 'codmobile_users.users';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_SESSION['user_id'])) {
        echo json_encode([
            'logged_in' => true,
            'user' => [
                'user_id'  => (int)$_SESSION['user_id'],
                'username' => $_SESSION['username'],
                'tag'      => $_SESSION['tag'],
                'role'     => $_SESSION['role'] ?? 'user',
            ],
        ], JSON_UNESCAPED_UNICODE);
    } else {
        echo json_encode(['logged_in' => false]);
    }
    exit;
}

$action = $_POST['action'] ?? 'login';

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    echo json_encode(['logged_in' => false]);
    exit;
}

$username = trim($_POST['username'] ?? '');
$tag      = trim($_POST['tag'] ?? '');
$password = $_POST['password'] ?? '';

if ($username === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Username and password are required.']);
    exit;
}

if ($action === 'register') {
    if ($tag === '') {
        http_response_code(400);
        echo json_encode(['error' => 'Tag is required to create an account.']);
        exit;
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $db->prepare("INSERT INTO $users_table (username, tag, password_hash) VALUES (?, ?, ?)");
    $stmt->bind_param('sss', $username, $tag, $hash);

    if (!$stmt->execute()) {
        $stmt->close();
        http_response_code(409);
        echo json_encode(['error' => 'That username and tag combination is already taken.']);
        exit;
    }

    $new_id = (int)$stmt->insert_id;
    $stmt->close();

    $_SESSION['user_id']  = $new_id;
    $_SESSION['username'] = $username;
    $_SESSION['tag']      = $tag;
    $_SESSION['role']     = 'user';

    echo json_encode([
        'logged_in' => true,
        'user' => [
            'user_id'  => $new_id,
            'username' => $username,
            'tag'      => $tag,
            'role'     => 'user',
        ],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Default: Login
if ($tag !== '') {
    $stmt = $db->prepare("SELECT user_id, username, tag, password_hash, role FROM $users_table WHERE username = ? AND tag = ? LIMIT 1");
    $stmt->bind_param('ss', $username, $tag);
} else {
    $stmt = $db->prepare("SELECT user_id, username, tag, password_hash, role FROM $users_table WHERE username = ? LIMIT 2");
    $stmt->bind_param('s', $username);
}

$stmt->execute();
$rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
$stmt->close();

if (count($rows) > 1) {
    http_response_code(400);
    echo json_encode(['error' => 'Multiple accounts share this username. Enter your tag too.']);
    exit;
}

$user = $rows[0] ?? null;
$valid_pass = $user && (
    password_verify($password, $user['password_hash']) ||
    hash_equals($user['password_hash'], $password)
);

if (!$valid_pass) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid username, tag, or password.']);
    exit;
}

$_SESSION['user_id']  = (int)$user['user_id'];
$_SESSION['username'] = $user['username'];
$_SESSION['tag']      = $user['tag'];
$_SESSION['role']     = $user['role'];

echo json_encode([
    'logged_in' => true,
    'user' => [
        'user_id'  => (int)$user['user_id'],
        'username' => $user['username'],
        'tag'      => $user['tag'],
        'role'     => $user['role'],
    ],
], JSON_UNESCAPED_UNICODE);
?>