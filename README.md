# Fonitas Web License

Official language-independent licensing protocol, specifications, contracts, and conformance test suite for web applications powered by Fonitas.

**Protocol v1.0.0.** This repository is the canonical specification and conformance suite for server-side domain-bound web licensing (`SELFHOSTED_PLATFORM` and `WEB_APPLICATION`). Language SDKs (PHP, Node.js/TypeScript, Python, Ruby, Go) are versioned independently and pin a tagged protocol release from this repository.

- [Protocol and integration rules](protocol/v1.md)
- [Machine-readable certificate contract](protocol/profile.json)
- [Application vectors](vectors/domain.json) (`WEB_APPLICATION` — require an `application_id` UUID)
- [Standalone platform vectors](vectors/platform.json) (`SELFHOSTED_PLATFORM` — forbid `application_id`, even after an OEM connection)
- [Executable reference checks](tests/check.mjs)
- [PHP Sodium signature check](tests/signatures.php)

Run from the repository root with Node 22+ and PHP 8.4+ with Sodium:

~~~sh
node tests/check.mjs
php -d ffi.enable=false tests/signatures.php
~~~

The Node check evaluates the complete fixture decisions (including duplicate JSON key rejection). The PHP check independently verifies the Ed25519 signature layer only. Neither needs network access, FFI, a Fonitas native library or third-party packages. Never trust a fixture key outside tests.

## Implementing an SDK

Keep PHP, TypeScript, Python, Ruby and other SDKs independently versioned. Pin a tagged protocol release (e.g. `v1.0.0`). Feed each vector's compact token, trusted key, expected site context and fixed clock to the SDK. Assert the decision, including signature-valid policy failures and cross-profile rejection. Run the same suite before each release. Add transport, storage, concurrency and key rotation tests per runtime. A green signature check alone does not establish conformance.

## Rollout & Adoption Status

- **Central Issuer (`gemvc/symfony_fonitas`):** Both `SELFHOSTED_PLATFORM` and `WEB_APPLICATION` profiles are enabled on `POST /api/v1/license/web/{activate,refresh,deactivate}` with host-routed `/.well-known/jwks.json`, buyer domain management (`/api/v1/license/me/purchases/{id}/web-domains*`), `VerifiedWebProductPaymentAuthority`, and public `web_domain_limit` offers (see `contracts/openapi/fonitas-v1.yaml`).
- **PHP SDK (`gemvc/fonitas-web-license-php`):** Standalone Composer package (`fonitas/web-license` `v1.0.0`) implementing both `SELFHOSTED_PLATFORM` and `WEB_APPLICATION` profiles with dedicated `issuer` vs `apiBaseUrl` configuration, atomic state storage, and full conformance tests.
- **First Web Product Consumer (`gemvc/fonitas-stcms-app-platform`):** Consumes `fonitas/web-license` `v1.0.0` directly via Composer for `SELFHOSTED_PLATFORM` runtime licensing, with `FONITAS_WEB_ISSUER` and `web_v1` browser installer support.
- **Next Steps:** Publish Node.js/TypeScript and Python SDKs and provision production `FONITAS_WEB_SEED_FILE` / `FONITAS_WEB_ISSUER` ingress for pilot rollout. The native device protocol and Rust ABI remain outside this specification.
