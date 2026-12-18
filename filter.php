<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

$limit = 3;
$page  = (isset($_GET['page']) && ctype_digit($_GET['page']) && (int)$_GET['page'] > 0)
    ? (int)$_GET['page']
    : 1;

$q         = trim($_GET['q'] ?? '');
$gun_type  = trim($_GET['gun_type'] ?? 'All');
$sort      = $_GET['sort'] ?? 'rating';
$exact     = ($_GET['exact'] ?? '0') === '1';
$mine      = ($_GET['mine'] ?? '0') === '1';
$favorites = ($_GET['favorites'] ?? '0') === '1';

$fav_join = '';
$where    = [];
$types    = '';
$params   = [];

// Bind JOIN parameter first so placeholder order matches the SQL
if ($favorites) {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'error'         => 'Please log in to filter by your favorites.',
            'auth_required' => true,
        ]);
        exit;
    }
    $fav_join = 'JOIN codmobile_loadouts.favorite_builds f_filter ON f_filter.build_id = b.build_id AND f_filter.user_id = ?';
    $types   .= 'i';
    $params[] = (int)$_SESSION['user_id'];
}

if ($mine) {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'error'         => 'Please log in to view your builds.',
            'auth_required' => true,
        ]);
        exit;
    }
    $where[]  = 'b.user_id = ?';
    $types   .= 'i';
    $params[] = (int)$_SESSION['user_id'];
}

$valid_types = ['Assault', 'SMG', 'LMG', 'Shotgun', 'Sniper', 'Marksman'];
if (in_array($gun_type, $valid_types, true)) {
    $where[]  = 'g.gun_type = ?';
    $types   .= 's';
    $params[] = $gun_type;
}

if ($q !== '') {
    if ($exact) {
        $where[]  = '(b.title = ? OR g.name = ?)';
        $types   .= 'ss';
        $params[] = $q;
        $params[] = $q;
    } else {
        $like     = '%' . $q . '%';
        $where[]  = '(b.title LIKE ? OR g.name LIKE ? OR g.gun_type LIKE ?)';
        $types   .= 'sss';
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
    }
}

$where_sql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$order_sql = match ($sort) {
    'az'        => 'ORDER BY b.title ASC, b.build_id ASC',
    'newest'    => 'ORDER BY b.build_id DESC',
    'favorites' => 'ORDER BY COUNT(DISTINCT fb.user_id) DESC, COALESCE(AVG(r.rating), 0) DESC, b.build_id DESC',
    default     => 'ORDER BY COALESCE(AVG(r.rating), 0) DESC, COUNT(DISTINCT r.review_id) DESC, b.build_id DESC',
};

$count_sql = "
    SELECT COUNT(*) AS total
    FROM codmobile_loadouts.builds b
    JOIN codmobile_loadouts.guns g ON g.gun_id = b.gun_id
    JOIN codmobile_users.users u ON u.user_id = b.user_id
    $fav_join
    $where_sql
";
$count_stmt = $db->prepare($count_sql);
if ($types !== '') {
    $count_stmt->bind_param($types, ...$params);
}
$count_stmt->execute();
$total_items = (int)$count_stmt->get_result()->fetch_assoc()['total'];
$count_stmt->close();

$total_pages = max(1, (int)ceil($total_items / $limit));
if ($page > $total_pages) {
    $page = $total_pages;
}
$offset = ($page - 1) * $limit;

$sql = "
    SELECT
        b.build_id, b.title, b.share_code, b.views,
        g.name AS gun_name, g.gun_type, g.damage, g.img,
        u.username AS creator_name, u.tag AS creator_tag,
        ROUND(AVG(r.rating), 1) AS avg_rating,
        COUNT(DISTINCT r.review_id) AS review_count,
        COUNT(DISTINCT fb.user_id) AS favorite_count
    FROM codmobile_loadouts.builds b
    JOIN codmobile_loadouts.guns g ON g.gun_id = b.gun_id
    JOIN codmobile_users.users u ON u.user_id = b.user_id
    $fav_join
    LEFT JOIN codmobile_loadouts.reviews r ON r.build_id = b.build_id
    LEFT JOIN codmobile_loadouts.favorite_builds fb ON fb.build_id = b.build_id
    $where_sql
    GROUP BY
        b.build_id, b.title, b.share_code, b.views,
        g.name, g.gun_type, g.damage, g.img,
        u.username, u.tag
    $order_sql
    LIMIT ? OFFSET ?
";

$stmt = $db->prepare($sql);
$list_types  = $types . 'ii';
$list_params = [...$params, $limit, $offset];
$stmt->bind_param($list_types, ...$list_params);
$stmt->execute();
$res = $stmt->get_result();

$builds = [];
while ($row = $res->fetch_assoc()) {
    $row['build_id']       = (int)$row['build_id'];
    $row['views']          = (int)$row['views'];
    $row['damage']         = (int)$row['damage'];
    $row['avg_rating']     = $row['avg_rating'] !== null ? (float)$row['avg_rating'] : null;
    $row['review_count']   = (int)$row['review_count'];
    $row['favorite_count'] = (int)$row['favorite_count'];
    $builds[] = $row;
}
$stmt->close();

echo json_encode([
    'page'        => $page,
    'limit'       => $limit,
    'total_items' => $total_items,
    'total_pages' => $total_pages,
    'builds'      => $builds,
], JSON_UNESCAPED_UNICODE);
?>
