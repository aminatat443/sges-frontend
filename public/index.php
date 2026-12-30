<?php

declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/backend/config/bootstrap.php';

use App\Services\ErrorHandler;
use App\Services\Router;

ErrorHandler::register();

ini_set('session.use_strict_mode', '1');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => ($_SERVER['HTTPS'] ?? '') === 'on',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
// Canonicaliser les anciens liens /frontend/public/... vers les routes publiques /frontend/....
if (preg_match('#^(.*?/frontend)/public(?=/|$)(.*)$#i', $uri, $ancienChemin) === 1) {
    $suffix = $ancienChemin[2] !== '' && strcasecmp($ancienChemin[2], '/index.php') !== 0
        ? $ancienChemin[2]
        : '/';
    $query = http_build_query($_GET);
    $destination = $ancienChemin[1] . $suffix . ($query !== '' ? '?' . $query : '');
    header('Location: ' . $destination, true, 302);
    exit;
}
$basePath = preg_match('#^(.*?/frontend)(?:/|$)#i', $uri, $frontendPath) === 1
    ? $frontendPath[1]
    : ((str_ends_with(strtolower($scriptDir), '/frontend/public'))
        ? (string) preg_replace('#/frontend/public$#i', '', $scriptDir)
        : $scriptDir);
define('BASE_PATH', $basePath);

// Comparaison insensible a la casse : sous Windows/XAMPP l'URL peut etre
// saisie en minuscules (/sgess/...) alors que SCRIPT_NAME reflete /SGESS/.
if ($basePath !== '' && strncasecmp($uri, $basePath, strlen($basePath)) === 0) {
    $uri = substr($uri, strlen($basePath));
}
// Tolerer un ancien acces direct via /SGESS/public/... (anciens favoris) :
// le segment /public est neutralise pour retomber sur la meme route.
if (strncasecmp($uri, '/public/', 8) === 0) {
    $uri = substr($uri, 7);
} elseif (strcasecmp($uri, '/public') === 0) {
    $uri = '/';
}
if ($uri === '' || $uri === false) {
    $uri = '/';
}

$router = new Router();
require SGES_ROOT . '/backend/legacy/routes/web.php';
require SGES_ROOT . '/backend/legacy/routes/api.php';

$router->dispatch($_SERVER['REQUEST_METHOD'], $uri);
