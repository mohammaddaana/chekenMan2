<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

$action = $_GET['action'] ?? '';
$dataDir = __DIR__ . '/data/';

function cleanPath($path) {
    return str_replace(['..', '\\'], ['', '/'], $path);
}

$targetFile = $dataDir . cleanPath($action) . '.json';

// 1. قراءة البيانات
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (file_exists($targetFile)) {
        echo file_get_contents($targetFile);
    } else {
        echo json_encode([]);
    }
    exit;
}

// 2. حفظ البيانات
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    $payload = json_decode($input, true);

    if (isset($payload['file']) && isset($payload['content'])) {
        $saveFile = $dataDir . cleanPath($payload['file']) . '.json';
        $dir = dirname($saveFile);
        
        if (!file_exists($dir)) {
            mkdir($dir, 0777, true);
        }

        file_put_contents($saveFile, json_encode($payload['content'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error']);
    }
    exit;
}