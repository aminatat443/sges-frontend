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
// Le front controller vit dans frontend/public, mais les URLs historiques
// restent exposees depuis la racine du site (/SGESS/).
$basePath = (string) preg_replace('#/frontend/public$#i', '', $scriptDir);
define('BASE_PATH', $basePath);

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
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
