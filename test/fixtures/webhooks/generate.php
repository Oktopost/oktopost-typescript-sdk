<?php
// Writes the webhook deliveries in this directory the way Oktopost-App builds and signs them
// (read at origin/master 9456ae7):
// - each payload: jsonencode($payload) with flags 0, as AbstractWebhook::fire does;
// - body: '[' . implode(',', $payloads) . ']', as WebhookJob::generatePayloadString does;
// - signature: hash_hmac('sha1', $body, $secret), as WebhookJob::prepareSecretHeader does;
// - secret: substr(base64_encode(bin2hex(random_bytes(32))), 0, 62), as WebhookModule::generateSecret does.
// jsonencode comes from the Oktopost-App checkout's vendor tree, so the bytes follow the version it pins.
//
// Usage: php generate.php <oktopost-app-checkout> [secret]
// Without a secret it makes a new one, and every signature in deliveries.ts changes with it.
// Copy the printed secret and signatures into deliveries.ts.

if ($argc < 2)
{
	fwrite(STDERR, "usage: php generate.php <oktopost-app-checkout> [secret]\n");
	exit(2);
}

$app = rtrim($argv[1], '/');
require "$app/vendor/composer-vendor/oktopost/jsonencode/src/jsonencode.php";

$installed = json_decode(file_get_contents("$app/vendor/composer-vendor/composer/installed.json"), true);
$jsonencode = current(array_filter(
	$installed['packages'] ?? $installed,
	fn ($package) => $package['name'] === 'oktopost/jsonencode'
));

$secret = $argv[2] ?? substr(base64_encode(bin2hex(random_bytes(32))), 0, 62);

function body(array $payloads): string
{
	return '[' . implode(',', array_map('jsonencode', $payloads)) . ']';
}

$deliveries = [
	// Two payloads with non-ASCII text, '/' and an emoji, which json_encode escapes under flags 0.
	'batch' => body([
		[
			'Id' => '0PO00000000001A',
			'Message' => "Café launch 🚀 https://okt.to/abc",
			'Title' => 'Запуск',
			'Network' => 'LinkedIn',
		],
		[
			'Id' => '0PO00000000002B',
			'Message' => 'Plain text',
			'Count' => 3,
		],
	]),
	// A string with an invalid UTF-8 byte: json_encode fails, and jsonencode drops the byte and
	// writes the rest of that string as raw UTF-8, '/' unescaped. No 4-byte character, since
	// WebhookPayload.Payload is a MySQL utf8 (3-byte) column.
	'raw-utf8' => body([
		[
			'Id' => '0PO00000000003C',
			'Message' => "Café Запуск /path \xff end",
		],
	]),
	// Not valid UTF-8, which the server never sends: it shows the HMAC is over the bytes.
	'invalid-utf8' => '[{"Message":"' . "\xff\xfe" . '"}]',
	// A UTF-8 byte order mark before a batch, which the server never sends.
	'bom' => "\xEF\xBB\xBF" . body([['Id' => '0PO00000000005E']]),
	// Verified bodies that are not a JSON array.
	'object' => jsonencode(['Id' => '0PO00000000004D']),
	'not-json' => 'not json',
];

$signatures = [];
foreach ($deliveries as $name => $body)
{
	file_put_contents(__DIR__ . "/$name.bin", $body);
	$signatures[$name] = hash_hmac('sha1', $body, $secret);
}

echo json_encode([
	'php' => PHP_VERSION,
	'jsonencode' => [$jsonencode['version'] ?? null, $jsonencode['source']['reference'] ?? null],
	'secret' => $secret,
	'signatures' => $signatures,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), "\n";
