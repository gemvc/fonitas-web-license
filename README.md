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

- **Central Issuer (`gemvc/symfony_fonitas`):** `SELFHOSTED_PLATFORM` endpoints (`POST /api/v1/license/web/activate`, `/refresh`, `/deactivate`) and host-routed `/.well-known/jwks.json` are implemented in parallel with legacy `/license/selfhosted/*` routes (see `contracts/openapi/fonitas-v1.yaml`). `WEB_APPLICATION` purchase authority is staged internally pending production enablement.
- **PHP SDK (`gemvc/fonitas-web-license-php`):** Standalone Composer package implementing both `SELFHOSTED_PLATFORM` and `WEB_APPLICATION` profiles against `v1.0.0`, with dedicated `issuer` vs `apiBaseUrl` configuration, atomic state storage, and full conformance tests.
- **First Web Product Consumer (`gemvc/fonitas-stcms-app-platform`):** `SELFHOSTED_PLATFORM` runtime licensing verified against `vectors/platform.json` and `vectors/domain.json`, migrating onto the standalone PHP SDK for production pilot rollout.
- **Next Steps:** Publish `fonitas-web-license-php`, migrate `fonitas-stcms-app-platform` pilot installations, enable `WEB_APPLICATION` in `symfony_fonitas`, and publish Node.js/TypeScript and Python SDKs. The native device protocol and Rust ABI remain outside this specification.
