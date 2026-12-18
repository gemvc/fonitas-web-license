<?php
declare(strict_types=1);
function decodePart(string $value): string {
    return sodium_base642bin($value, SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);
}
foreach (['domain', 'platform'] as $profile) {
    $data = json_decode(file_get_contents(__DIR__."/../vectors/$profile.json"), true, 32, JSON_THROW_ON_ERROR);
    $key = decodePart($data['key']['x']);
    foreach ($data['cases'] as $case) {
        [$header, $body, $signature] = explode('.', $case['token']);
        $valid = sodium_crypto_sign_verify_detached(decodePart($signature), $header.'.'.$body, $key);
        if ($valid !== ($case['expected'] !== 'signature')) {
            throw new RuntimeException($case['name']);
        }
    }
    echo count($data['cases'])." signature checks passed. Policy not evaluated.\n";
}
