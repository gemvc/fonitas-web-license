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

## Rollout

Review the draft against the issuer first. Add backend support in parallel with legacy routes, qualify the PHP SDK, then migrate one pilot installation explicitly. Preserve existing credentials until the new enrollment succeeds. Node.js is the next proposed SDK. The native device protocol and Rust ABI are outside this change.
