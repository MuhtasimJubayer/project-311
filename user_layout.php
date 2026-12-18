<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'error'         => 'Please log in to view your user layouts.',
        'auth_required' => true,
    ]);
    exit;
}

$user_id = (int)$_SESSION['user_id'];

try {
    $stmt = $db->prepare("
        SELECT *
        FROM codmobile_users.user_layouts
        WHERE user_id = ?
        ORDER BY layout_name ASC
    ");
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $res = $stmt->get_result();

    $layouts = [];
    while ($row = $res->fetch_assoc()) {
        if (isset($row['user_id'])) {
            $row['user_id'] = (int)$row['user_id'];
        }
        $layouts[] = $row;
    }
    $stmt->close();

    echo json_encode([
        'count'   => count($layouts),
        'layouts' => $layouts,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error while loading user layouts.']);
}
?>