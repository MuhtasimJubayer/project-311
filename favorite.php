<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'error'         => 'Please log in to favorite builds.',
        'auth_required' => true,
    ]);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$raw_id = is_array($input) ? ($input['build_id'] ?? null) : ($_POST['build_id'] ?? null);// 2 ways to get build_id from either JSON body or form data

if (!is_numeric($raw_id) || (int)$raw_id <= 0 || (string)(int)$raw_id !== trim((string)$raw_id)) {
    http_response_code(400);
    echo json_encode(['error' => 'A valid positive integer build_id is required.']);
    exit;
}

$user_id  = (int)$_SESSION['user_id'];
$build_id = (int)$raw_id;

try {
    // Verify the build exists
    $build_check = $db->prepare("SELECT 1 FROM codmobile_loadouts.builds WHERE build_id = ? LIMIT 1");
    $build_check->bind_param('i', $build_id);
    $build_check->execute();
    if (!$build_check->get_result()->fetch_row()) {
        $build_check->close();
        http_response_code(404);
        echo json_encode(['error' => 'Build not found.']);
        exit;
    }
    $build_check->close();

    // Check if already favorited
    $check = $db->prepare("
        SELECT 1
        FROM codmobile_loadouts.favorite_builds
        WHERE user_id = ? AND build_id = ?
        LIMIT 1
    ");
    $check->bind_param('ii', $user_id, $build_id);
    $check->execute();
    $exists = (bool)$check->get_result()->fetch_row();
    $check->close();

    if ($exists) {
        $del = $db->prepare("
            DELETE FROM codmobile_loadouts.favorite_builds
            WHERE user_id = ? AND build_id = ?
        ");
        $del->bind_param('ii', $user_id, $build_id);
        $del->execute();
        $del->close();
        $favorited = false;
    } else {
        $ins = $db->prepare("
            INSERT INTO codmobile_loadouts.favorite_builds (user_id, build_id)
            VALUES (?, ?)
        ");
        $ins->bind_param('ii', $user_id, $build_id);
        $ins->execute();
        $ins->close();
        $favorited = true;
    }

    // Return fresh total favorite count for this build
    $count_stmt = $db->prepare("
        SELECT COUNT(*) AS total
        FROM codmobile_loadouts.favorite_builds
        WHERE build_id = ?
    ");
    $count_stmt->bind_param('i', $build_id);
    $count_stmt->execute();
    $favorite_count = (int)$count_stmt->get_result()->fetch_assoc()['total'];
    $count_stmt->close();

    echo json_encode([
        'build_id'       => $build_id,
        'favorited'      => $favorited,
        'favorite_count' => $favorite_count,
    ], JSON_UNESCAPED_UNICODE);
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error while updating favorite.']);
}
?>