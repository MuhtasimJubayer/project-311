<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

// --- MODE 1: Single build (?build_id=11&count_view=1) ---
if (isset($_GET['build_id'])) {
    if (!ctype_digit($_GET['build_id']) || (int)$_GET['build_id'] <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'A valid positive integer build_id is required']);
        exit;
    }

    $build_id = (int)$_GET['build_id'];

    // Increment views only when explicitly requested by build.html
    if (($_GET['count_view'] ?? '0') === '1') {
        // Optional: uncomment the lines below to count only once per browser session
        // if (empty($_SESSION['viewed_builds'][$build_id])) {
        //     $_SESSION['viewed_builds'][$build_id] = true;
            $view_stmt = $db->prepare("
                UPDATE codmobile_loadouts.builds
                SET views = views + 1
                WHERE build_id = ?
            ");
            $view_stmt->bind_param('i', $build_id);
            $view_stmt->execute();
            $view_stmt->close();
        // }
    }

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
        LEFT JOIN codmobile_loadouts.reviews r ON r.build_id = b.build_id
        LEFT JOIN codmobile_loadouts.favorite_builds fb ON fb.build_id = b.build_id
        WHERE b.build_id = ?
        GROUP BY
            b.build_id, b.title, b.share_code, b.views,
            g.name, g.gun_type, g.damage, g.img,
            u.username, u.tag
        LIMIT 1
    ";
    $stmt = $db->prepare($sql);
    $stmt->bind_param('i', $build_id);
    $stmt->execute();
    $build = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$build) {
        http_response_code(404);
        echo json_encode(['error' => 'Build not found']);
        exit;
    }

    $is_favorited = false;
    if (isset($_SESSION['user_id'])) {
        $uid = (int)$_SESSION['user_id'];
        $fav_check = $db->prepare("
            SELECT 1
            FROM codmobile_loadouts.favorite_builds
            WHERE user_id = ? AND build_id = ?
            LIMIT 1
        ");
        $fav_check->bind_param('ii', $uid, $build_id);
        $fav_check->execute();
        $is_favorited = (bool)$fav_check->get_result()->fetch_row();
        $fav_check->close();
    }

    $att_stmt = $db->prepare("
        SELECT
            ba.slot_name,
            a.code,
            a.name AS attachment_name,
            a.category
        FROM codmobile_loadouts.build_attachments ba
        JOIN codmobile_loadouts.attachments a ON a.attachment_id = ba.attachment_id
        WHERE ba.build_id = ?
        ORDER BY FIELD(
            ba.slot_name,
            'Muzzle', 'Barrel', 'Optic', 'Stock',
            'Perk', 'Laser', 'Underbarrel', 'Ammunition', 'Rear Grip'
        ) ASC
        LIMIT 5
    ");
    $att_stmt->bind_param('i', $build_id);
    $att_stmt->execute();
    $att_res = $att_stmt->get_result();

    $attachments = [];
    while ($row = $att_res->fetch_assoc()) {
        $attachments[] = [
            'slot_name' => $row['slot_name'],
            'code'      => $row['code'],
            'name'      => $row['attachment_name'],
            'category'  => $row['category'],
        ];
    }
    $att_stmt->close();

    $build['build_id']       = (int)$build['build_id'];
    $build['views']          = (int)$build['views'];
    $build['damage']         = (int)$build['damage'];
    $build['avg_rating']     = $build['avg_rating'] !== null ? (float)$build['avg_rating'] : null;
    $build['review_count']   = (int)$build['review_count'];
    $build['favorite_count'] = (int)$build['favorite_count'];
    $build['is_favorited']   = $is_favorited;
    $build['attachments']    = $attachments;

    echo json_encode($build, JSON_UNESCAPED_UNICODE);
    exit;
}

// --- MODE 2: Simple paginated list ---
$limit = 3;
$page  = (isset($_GET['page']) && ctype_digit($_GET['page']) && (int)$_GET['page'] > 0)
    ? (int)$_GET['page']
    : 1;

$count_res   = $db->query("SELECT COUNT(*) AS total FROM codmobile_loadouts.builds");
$total_items = (int)$count_res->fetch_assoc()['total'];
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
    LEFT JOIN codmobile_loadouts.reviews r ON r.build_id = b.build_id
    LEFT JOIN codmobile_loadouts.favorite_builds fb ON fb.build_id = b.build_id
    GROUP BY
        b.build_id, b.title, b.share_code, b.views,
        g.name, g.gun_type, g.damage, g.img,
        u.username, u.tag
    ORDER BY b.build_id ASC
    LIMIT ? OFFSET ?
";

$stmt = $db->prepare($sql);
$stmt->bind_param('ii', $limit, $offset);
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
