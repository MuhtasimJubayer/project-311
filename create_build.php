<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'layout_connect.php';

$slot_order = [
    'Muzzle', 'Barrel', 'Optic', 'Stock',
    'Perk', 'Laser', 'Underbarrel', 'Ammunition', 'Rear Grip',
];

// Set $min_attachments = 5 if you want to require all 5 slots filled
$min_attachments = 1;
$max_attachments = 5;

$method = $_SERVER['REQUEST_METHOD'];

// --- GET: Form options (guns + communities) or compatible attachments for a gun ---
if ($method === 'GET') {// To get the list of guns and communities, or to get compatible attachments for a specific gun
    if (isset($_GET['gun_id'])) {
        if (!ctype_digit($_GET['gun_id']) || (int)$_GET['gun_id'] <= 0) {
            http_response_code(400);
            echo json_encode(['error' => 'A valid positive integer gun_id is required.']);
            exit;
        }

        $gun_id = (int)$_GET['gun_id'];
        $stmt = $db->prepare("
            SELECT
                a.attachment_id,
                a.code,
                a.name,
                TRIM(SUBSTRING_INDEX(a.category, ' (', 1)) AS slot_name
            FROM codmobile_loadouts.gun_attachments ga
            JOIN codmobile_loadouts.attachments a
                ON a.attachment_id = ga.attachment_id
            WHERE ga.gun_id = ?
            ORDER BY FIELD(
                TRIM(SUBSTRING_INDEX(a.category, ' (', 1)),
                'Muzzle', 'Barrel', 'Optic', 'Stock',
                'Perk', 'Laser', 'Underbarrel', 'Ammunition', 'Rear Grip'
            ) ASC, a.name ASC
        ");// substing divided by (
        $stmt->bind_param('i', $gun_id);
        $stmt->execute();
        $res = $stmt->get_result();

        $attachments = [];
        while ($row = $res->fetch_assoc()) {
            $attachments[] = [
                'attachment_id' => (int)$row['attachment_id'],
                'code'          => $row['code'],
                'name'          => $row['name'],
                'slot_name'     => $row['slot_name'],
            ];
        }
        $stmt->close();

        echo json_encode([
            'gun_id'      => $gun_id,
            'attachments' => $attachments,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $guns_res = $db->query("
        SELECT gun_id, name, gun_type, damage
        FROM codmobile_loadouts.guns
        ORDER BY gun_type ASC, name ASC
    ");
    $guns = [];
    while ($row = $guns_res->fetch_assoc()) {
        $guns[] = [
            'gun_id'   => (int)$row['gun_id'],
            'name'     => $row['name'],
            'gun_type' => $row['gun_type'],
            'damage'   => (int)$row['damage'],
        ];
    }

    $comm_res = $db->query("
        SELECT community_id, name
        FROM codmobile_loadouts.communities
        ORDER BY name ASC
    ");
    $communities = [];
    while ($row = $comm_res->fetch_assoc()) {
        $communities[] = [
            'community_id' => (int)$row['community_id'],
            'name'         => $row['name'],
        ];
    }//getting list for dropdown selection of guns and communities for the build creation form

    echo json_encode([
        'guns'            => $guns,
        'communities'     => $communities,
        'slot_order'      => $slot_order,
        'min_attachments' => $min_attachments,
        'max_attachments' => $max_attachments,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// POST: Create a new build with required attachments ---
if ($method === 'POST') {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'error'         => 'Please log in to post a build.',
            'auth_required' => true,
        ]);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON payload.']);
        exit;
    }

    $user_id = (int)$_SESSION['user_id'];
    $title   = trim((string)($input['title'] ?? ''));

    $raw_gun = $input['gun_id'] ?? null;
    if (!is_numeric($raw_gun) || (int)$raw_gun <= 0 || (string)(int)$raw_gun !== trim((string)$raw_gun)) {
        http_response_code(400);
        echo json_encode(['error' => 'Please select a valid gun.']);
        exit;
    }
    $gun_id = (int)$raw_gun;

    $title_len = function_exists('mb_strlen') ? mb_strlen($title) : strlen($title);
    if ($title === '' || $title_len > 150) {
        http_response_code(400);
        echo json_encode(['error' => 'Build title is required (maximum 150 characters).']);
        exit;
    }

    $raw_share = trim((string)($input['share_code'] ?? ''));
    $share_len = function_exists('mb_strlen') ? mb_strlen($raw_share) : strlen($raw_share);
    if ($share_len > 100) {
        http_response_code(400);
        echo json_encode(['error' => 'Share code must be 100 characters or fewer.']);
        exit;
    }
    // Convert empty string to NULL so multiple builds without a share code don't collide on UNIQUE
    $share_code = ($raw_share === '') ? null : $raw_share;

    $raw_comm = $input['community_id'] ?? null;
    $community_id = null;
    if ($raw_comm !== null && $raw_comm !== '') {
        if (!is_numeric($raw_comm) || (int)$raw_comm <= 0 || (string)(int)$raw_comm !== trim((string)$raw_comm)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid community selection.']);
            exit;
        }
        $community_id = (int)$raw_comm;
    }

    if (!isset($input['attachments']) || !is_array($input['attachments'])) {
        http_response_code(400);
        echo json_encode(['error' => 'You must provide attachments for this build.']);
        exit;
    }

    $attachment_ids = [];
    foreach ($input['attachments'] as $raw_id) {
        if (!is_numeric($raw_id) || (int)$raw_id <= 0 || (string)(int)$raw_id !== trim((string)$raw_id)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid attachment selection.']);
            exit;
        }
        $id = (int)$raw_id;
        $attachment_ids[$id] = $id;
    }
    $attachment_ids = array_values($attachment_ids);

    if (count($attachment_ids) < $min_attachments) {
        http_response_code(400);
        $label = $min_attachments === 1 ? 'attachment' : 'attachments';
        echo json_encode(['error' => "Please select at least {$min_attachments} {$label}."]);
        exit;
    }
    if (count($attachment_ids) > $max_attachments) {
        http_response_code(400);
        echo json_encode(['error' => "A build can have at most {$max_attachments} attachments."]);
        exit;
    }

    $tx_started = false;

    try {
        // Verify gun exists
        $gun_check = $db->prepare("SELECT 1 FROM codmobile_loadouts.guns WHERE gun_id = ? LIMIT 1");
        $gun_check->bind_param('i', $gun_id);
        $gun_check->execute();
        if (!$gun_check->get_result()->fetch_row()) {
            $gun_check->close();
            http_response_code(400);
            echo json_encode(['error' => 'Selected gun does not exist.']);
            exit;
        }
        $gun_check->close();

        // Verify community exists if provided
        if ($community_id !== null) {
            $comm_check = $db->prepare("SELECT 1 FROM codmobile_loadouts.communities WHERE community_id = ? LIMIT 1");
            $comm_check->bind_param('i', $community_id);
            $comm_check->execute();
            if (!$comm_check->get_result()->fetch_row()) {
                $comm_check->close();
                http_response_code(400);
                echo json_encode(['error' => 'Selected community does not exist.']);
                exit;
            }
            $comm_check->close();
        }

        // Verify every chosen attachment exists and is compatible with this gun, and derive slot_name
        $placeholders = implode(',', array_fill(0, count($attachment_ids), '?'));
        $check_types  = 'i' . str_repeat('i', count($attachment_ids));
        $check_params = array_merge([$gun_id], $attachment_ids);

        $att_check = $db->prepare("
            SELECT
                a.attachment_id,
                TRIM(SUBSTRING_INDEX(a.category, ' (', 1)) AS slot_name
            FROM codmobile_loadouts.gun_attachments ga
            JOIN codmobile_loadouts.attachments a
                ON a.attachment_id = ga.attachment_id
            WHERE ga.gun_id = ?
              AND a.attachment_id IN ($placeholders)
        ");
        $att_check->bind_param($check_types, ...$check_params);
        $att_check->execute();
        $att_rows = $att_check->get_result()->fetch_all(MYSQLI_ASSOC);
        $att_check->close();

        if (count($att_rows) !== count($attachment_ids)) {
            http_response_code(400);
            echo json_encode(['error' => 'One or more selected attachments are not compatible with this gun.']);
            exit;
        }

        $used_slots = [];
        $selected   = [];
        foreach ($att_rows as $row) {
            $slot_name = $row['slot_name'];
            if (!in_array($slot_name, $slot_order, true)) {
                http_response_code(400);
                echo json_encode(['error' => "Invalid attachment slot: {$slot_name}."]);
                exit;
            }
            if (isset($used_slots[$slot_name])) {
                http_response_code(400);
                echo json_encode(['error' => "You can only equip one attachment in the {$slot_name} slot."]);
                exit;
            }
            $used_slots[$slot_name] = true;
            $selected[] = [
                'attachment_id' => (int)$row['attachment_id'],
                'slot_name'     => $slot_name,
            ];
        }

        // Insert build + attachments atomically
        $db->begin_transaction();
        $tx_started = true;

        $insert_build = $db->prepare("
            INSERT INTO codmobile_loadouts.builds (user_id, gun_id, community_id, title, share_code)
            VALUES (?, ?, ?, ?, ?)
        ");
        $insert_build->bind_param('iiiss', $user_id, $gun_id, $community_id, $title, $share_code);
        $insert_build->execute();
        $build_id = (int)$insert_build->insert_id;
        $insert_build->close();

        $insert_att = $db->prepare("
            INSERT INTO codmobile_loadouts.build_attachments (build_id, attachment_id, slot_name)
            VALUES (?, ?, ?)
        ");
        foreach ($selected as $item) {
            $insert_att->bind_param('iis', $build_id, $item['attachment_id'], $item['slot_name']);
            $insert_att->execute();
        }
        $insert_att->close();

        $db->commit();
        $tx_started = false;

        http_response_code(201);
        echo json_encode([
            'build_id' => $build_id,
            'message'  => 'Build posted successfully.',
        ], JSON_UNESCAPED_UNICODE);
    } catch (mysqli_sql_exception $e) {
        if ($tx_started) {
            $db->rollback();
        }
        $errno    = (int)$e->getCode();
        $sqlstate = $e->getSqlState();

        if ($errno === 1062) {
            http_response_code(409);
            $msg = str_contains($e->getMessage(), 'share_code')
                ? 'That share code is already used by another build.'
                : 'Duplicate attachment slot detected for this build.';
            echo json_encode(['error' => $msg]);
        } elseif ($sqlstate === '45000' || $errno === 1644) {
            http_response_code(400);
            echo json_encode(['error' => $e->getMessage()]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Database error while saving the build.']);
        }
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed.']);
?>