<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {// if not get request, return 405
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

if (!isset($_SESSION['user_id'])) {// user id not exists in url
    http_response_code(401);
    echo json_encode([
        'error'         => 'Please log in to view your profile.',
        'auth_required' => true,
    ]);
    exit;
}

$user_id = (int)$_SESSION['user_id'];

try {
    $user_stmt = $db->prepare("
        SELECT user_id, username, tag, role, created
        FROM codmobile_users.users
        WHERE user_id = ?
        LIMIT 1
    ");
    $user_stmt->bind_param('i', $user_id);
    $user_stmt->execute();
    $user = $user_stmt->get_result()->fetch_assoc();
    $user_stmt->close();

    if (!$user) {
        http_response_code(404);
        echo json_encode(['error' => 'User not found.']);
        exit;
    }

    $prof_stmt = $db->prepare("
        SELECT in_game_uid, fav_gun_class, region, bio
        FROM codmobile_users.user_profiles
        WHERE user_id = ?
        LIMIT 1
    ");
    $prof_stmt->bind_param('i', $user_id);
    $prof_stmt->execute();
    $profile = $prof_stmt->get_result()->fetch_assoc();
    $prof_stmt->close();

    $set_stmt = $db->prepare("
        SELECT theme_mode, gyroscope_enabled, recc_device, ads_sensitivity, Settings_code
        FROM codmobile_users.user_settings
        WHERE user_id = ?
        LIMIT 1
    ");
    $set_stmt->bind_param('i', $user_id);
    $set_stmt->execute();
    $settings = $set_stmt->get_result()->fetch_assoc();
    $set_stmt->close();

    echo json_encode([
        'user'     => $user,
        'profile'  => $profile ?: null,
        'settings' => $settings ?: null,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error while loading profile.']);
}
?>