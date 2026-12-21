# Fonitas Web License

Official language-independent licensing protocol, specifications, contracts, and conformance test suite for web applications powered by Fonitas.

**Draft 0.2 · review only.** This repository defines the proposed server-side domain profile. No public API deployment or SDK release is implied. Existing Selfhosted and native certificates keep their current contracts.

- [Protocol and integration rules](protocol/v1.md)
- [Machine-readable certificate contract](protocol/profile.json)
- [Application vectors](vectors/domain.json) require an application UUID.
- [Standalone platform vectors](vectors/platform.json) forbid an application UUID, even after an OEM connection.
- [Executable reference checks](tests/check.mjs)

Run from the repository root with Node 22+ and PHP 8.4+ with Sodium.

~~~sh
node tests/check.mjs
php tests/signatures.php
~~~

The Node check evaluates the complete fixture decisions. The PHP check independently verifies the signature layer only. Neither needs network access, FFI, a Fonitas native library or third-party packages. These are test tools, not production JWT parsers. Never trust a fixture key outside tests.

## Implementing an SDK

Keep PHP, TypeScript, Python, Ruby and other SDKs independently versioned. Pin a reviewed protocol commit. Feed each vector's compact token, trusted key, expected site context and fixed clock to the SDK. Assert the decision, including signature-valid policy failures. Run the same suite before each release. Add transport, storage, concurrency and key rotation tests per runtime. A green signature check alone does not establish conformance.

## Rollout & Adoption Status

- **Central Issuer (`gemvc/symfony_fonitas`):** `SELFHOSTED_PLATFORM` endpoints (`POST /api/v1/license/web/activate`, `/refresh`, `/deactivate`) are implemented in parallel with legacy `/license/selfhosted/*` routes (see `contracts/openapi/fonitas-v1.yaml`).
- **PHP Platform Consumer (`gemvc/fonitas-stcms-app-platform`):** `WebLicenseCertificate`, `WebLicenseAuthority`, and `RuntimeLicense` (`FONITAS_LICENSE_PROTOCOL=web_v1` / `FONITAS_INSTALLATION_ID`) are implemented and verified in CI (`tests/web-license-v1-unit.php`) against the pinned `vectors/platform.json` and cross-profile `vectors/domain.json` vectors, keeping strict separation from legacy `EdDSA`/`JWT` tokens.
- **Next Steps:** Extract/publish standalone versioned PHP and Node.js SDKs for `WEB_APPLICATION` developer app licensing, then migrate pilot installations explicitly while preserving existing credentials until new enrollment succeeds. The native device protocol and Rust ABI remain outside this specification.
