<?php
/**
 * proxy.php — 居家风水智能布局勘测助手 · 轻量 AI 网关转发
 * -----------------------------------------------------------------------------
 * 作用：把浏览器发来的多模态识别请求，转发给上游大模型服务（OpenAI 兼容接口），
 *       并补全 CORS 响应头，从而解决纯前端页面直连第三方 API 的跨域限制。
 *
 * 【宝塔部署步骤】
 *   1. 将本文件与 index.html / app.js / data.js 一起放到站点根目录。
 *   2. 站点所用 PHP 需启用 curl 扩展：
 *      宝塔面板 → 软件商店 → 对应 PHP 版本 → 设置 → 安装扩展 → 勾选 curl。
 *   3. 前端「模型设置」的「网关地址」填：https://你的域名/proxy.php
 *   4. 建议站点开启 HTTPS，避免浏览器混合内容拦截。
 *
 * 【密钥存放（两种方式，任选其一）】
 *   A. 服务器端固定（更安全，密钥不暴露给浏览器）：
 *      填写下方 $SERVER_API_KEY 与 $DEFAULT_UPSTREAM；
 *      前端「模型设置」里 API Key、Base URL 可留空，只填模型名即可。
 *   B. 前端透传（灵活，可随时换服务商）：
 *      $SERVER_API_KEY 留空；前端照常填写 Base URL / API Key / 模型名，
 *      网关会透传前端传来的 Authorization 与 X-Upstream-Base。
 * ========================================================================== */

/* ============ 可选：服务器端固定配置（留空则透传前端） ============ */
$SERVER_API_KEY   = '';                          // 例如 'sk-xxxxxx'；留空 = 使用前端传来的 Key
$DEFAULT_UPSTREAM = 'https://api.openai.com/v1'; // 无 X-Upstream-Base 头时使用的上游 Base URL
$TIMEOUT          = 60;                           // 转发超时（秒）
/* ============================================================== */

/* ---------------------------- CORS 响应头 ---------------------------- */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Upstream-Base, X-Target-URL, x-api-key, anthropic-version');
header('Access-Control-Max-Age: 86400');

/* 预检请求直接放行 */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* 健康检查：浏览器直接 GET 打开本文件，即可查看运行环境与 curl 是否可用 */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array(
        'ok'          => function_exists('curl_init'),
        'service'     => '居家风水助手 AI 网关',
        'php_version' => PHP_VERSION,
        'curl'        => function_exists('curl_init') ? '已启用' : '未启用（请为当前 PHP 安装 curl 扩展）',
        'usage'       => '前端「模型设置」的网关地址填写本文件的完整 URL 即可'
    ), JSON_UNESCAPED_UNICODE);
    exit;
}

/* 仅接受 POST */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Only POST is allowed'));
    exit;
}

/* 依赖检查：curl */
if (!function_exists('curl_init')) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'PHP curl 扩展未启用，请在宝塔为当前 PHP 安装 curl 扩展'));
    exit;
}

/* ------------------------- 读取请求头 ------------------------- */
$headersIn = array();
if (function_exists('getallheaders')) {
    foreach (getallheaders() as $k => $v) {
        $headersIn[strtolower($k)] = $v;
    }
} else {
    // 兼容部分 CGI 环境没有 getallheaders 的情况
    foreach ($_SERVER as $k => $v) {
        if (strpos($k, 'HTTP_') === 0) {
            $name = strtolower(str_replace('_', '-', substr($k, 5)));
            $headersIn[$name] = $v;
        }
    }
}

/* ------------------------- 确定目标 endpoint ------------------------- */
/* 优先使用前端传来的完整目标地址 X-Target-URL（协议无关，兼容 OpenAI / Anthropic）；
   否则回退到 X-Upstream-Base + /chat/completions；再否则用服务器默认上游。 */
$targetUrl = '';
if (!empty($headersIn['x-target-url'])) {
    $targetUrl = trim($headersIn['x-target-url']);
} else {
    $base = !empty($headersIn['x-upstream-base']) ? trim($headersIn['x-upstream-base']) : $DEFAULT_UPSTREAM;
    $targetUrl = rtrim($base, '/') . '/chat/completions';
}

/* 只允许 http/https，防止 SSRF 到本地文件/内网协议 */
if (!preg_match('#^https?://#i', $targetUrl)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Invalid target URL'));
    exit;
}

/* 判断上游协议：地址含 /messages 或 anthropic 视为 Anthropic */
$isAnthropic = (stripos($targetUrl, '/messages') !== false) || (stripos($targetUrl, 'anthropic') !== false);

/* ------------------------- 组装转发请求头 ------------------------- */
$body       = file_get_contents('php://input');
$fwdHeaders = array('Content-Type: application/json');

if ($SERVER_API_KEY !== '') {
    /* 服务器端固定密钥：按协议注入 */
    if ($isAnthropic) {
        $fwdHeaders[] = 'x-api-key: ' . $SERVER_API_KEY;
        $fwdHeaders[] = 'anthropic-version: 2023-06-01';
    }
    $fwdHeaders[] = 'Authorization: Bearer ' . $SERVER_API_KEY;
} else {
    /* 透传前端鉴权头 */
    if (!empty($headersIn['authorization']))    $fwdHeaders[] = 'Authorization: ' . $headersIn['authorization'];
    if (!empty($headersIn['x-api-key']))        $fwdHeaders[] = 'x-api-key: ' . $headersIn['x-api-key'];
    if (!empty($headersIn['anthropic-version'])) $fwdHeaders[] = 'anthropic-version: ' . $headersIn['anthropic-version'];
    elseif ($isAnthropic)                        $fwdHeaders[] = 'anthropic-version: 2023-06-01';
}

/* ------------------------- 转发到上游 ------------------------- */
$ch = curl_init($targetUrl);
curl_setopt_array($ch, array(
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => $body,
    CURLOPT_HTTPHEADER     => $fwdHeaders,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => $TIMEOUT,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
));

$resp = curl_exec($ch);

if ($resp === false) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Upstream request failed: ' . $err));
    exit;
}

$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$ctype  = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
curl_close($ch);

/* 原样回传上游状态码与响应体 */
http_response_code($status ? $status : 200);
header('Content-Type: ' . ($ctype ? $ctype : 'application/json; charset=utf-8'));
echo $resp;
