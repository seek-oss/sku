# CSP

## Purpose

How sku delivers Content Security Policy for SSR document responses.
SSR always uses HTTP headers, not HTML meta tags.
The policy is derived from the document shell plus dynamic nonces and hashes.

## Requirements

### Requirement: SSR CSP is delivered as HTTP headers

When CSP is enabled for an SSR app, sku MUST set Content Security Policy via HTTP response headers, not HTML `http-equiv` meta tags.

#### Scenario: Enforcing CSP header on HTML responses

- **WHEN** CSP is enabled and sku begins streaming an HTML document response
- **THEN** the response includes a `Content-Security-Policy` header before the body is sent

#### Scenario: No meta http-equiv CSP

- **WHEN** CSP is enabled for an SSR app
- **THEN** sku MUST NOT inject a `Content-Security-Policy` meta `http-equiv` tag as the policy delivery mechanism

### Requirement: CSP is derived from shell HTML plus dynamic values

sku MUST generate the SSR CSP from the rendered document shell (known script tags and origins).

Sku MUST allow dynamic values such as nonces and hashes of known bootstrap script bodies.

#### Scenario: Shell scripts are allowed

- **WHEN** the document shell includes sku bootstrap or other shell script tags
- **THEN** those scripts are permitted by the generated `script-src` policy

#### Scenario: Hashable bootstrap script bodies

- **WHEN** CSP is enabled and sku emits known inline bootstrap script content
- **THEN** those exact script bodies are available for hashing into the CSP policy

### Requirement: SSR uses at most one CSP nonce per render, only when requested

For an SSR HTML response, sku MUST generate at most one CSP nonce, only when explicitly requested (by consumer code or by sku when attaching a `nonce` to scripts).

When requested, sku MUST reuse that same value everywhere for the response.

Sku MUST expose that request via `getCspNonce` from `sku/runtime`.

Sku MUST NOT provide an SSR API that creates additional distinct nonces for the same response (unlike static/webpack `createUnsafeNonce`).

Sku MUST include `'nonce-…'` in the CSP header only if a nonce was requested.

If CSP is enabled but nothing requested a nonce, the CSP header MUST still be emitted without a nonce allowance.

#### Scenario: Nonce omitted from CSP when never requested

- **WHEN** CSP is enabled for an SSR HTML response
- **AND** neither consumer code nor sku requested a nonce during that request
- **THEN** the CSP header does not include a `'nonce-…'` source

#### Scenario: Requested nonce appears once in CSP and is reused

- **WHEN** a nonce is requested during an SSR render
- **THEN** sku generates exactly one nonce for that request
- **AND** the CSP header includes that nonce
- **AND** every subsequent request for the nonce on that response returns the same value
- **AND** sku-owned nonce-bearing scripts for that response use that same value

#### Scenario: Consumer requests the shared nonce

- **WHEN** consumer middleware or loaders explicitly request the SSR CSP nonce via `getCspNonce` from `sku/runtime` during a request
- **THEN** they receive the request nonce
- **AND** that nonce matches the nonce used in the CSP header and React stream for that response (when the header includes a nonce)

#### Scenario: No multi-nonce factory on SSR

- **WHEN** an SSR app needs CSP nonces
- **THEN** consumers MUST NOT use webpack/static `createUnsafeNonce` as the SSR API
- **AND** sku MUST NOT expose an SSR helper that returns a new distinct nonce on each call for the same response

#### Scenario: Injected scripts can carry the CSP nonce

- **WHEN** an app injects a `<script>` carrying the nonce from `getCspNonce()` (imported from `sku/runtime`) via `useInsertHtml`
- **THEN** the response `script-src` includes that `'nonce-…'`
- **AND** the script is not required to be hashable at header-derivation time

### Requirement: Report-Only CSP may coexist with an enforcing policy

SSR apps MUST support a Report-Only CSP that can be set in addition to an enforcing CSP.

#### Scenario: Report-Only header alongside enforcing policy

- **WHEN** both enforcing CSP and Report-Only CSP are enabled
- **THEN** the response includes both `Content-Security-Policy` and `Content-Security-Policy-Report-Only` headers

#### Scenario: Report-Only only

- **WHEN** only Report-Only CSP is enabled
- **THEN** the response includes `Content-Security-Policy-Report-Only` and does not require an enforcing `Content-Security-Policy` header

### Requirement: SSR CSP assumes relative publicPath only

SSR CSP MUST assume a relative `publicPath` so Document assets are covered by `'self'`.

Absolute `http(s)` / CDN `publicPath` is not supported.

Third-party script hosts are allowed through `extraSources['script-src']` on each policy.

#### Scenario: Relative publicPath with CSP enabled

- **WHEN** CSP is enabled and `publicPath` is a relative path
- **AND** sku streams an HTML document whose assets use that relative path
- **THEN** the CSP header allows those assets via `'self'` (and nonces/hashes as applicable)
- **AND** sku does not require an absolute/`CDN` origin allowance for sku-owned Document assets

### Requirement: SSR CSP is configured through one `csp` option

SSR apps MUST configure CSP through a `csp` option with two peer policies, `enforced` and `reportOnly`.
Each policy MUST accept `true` or an object with optional `extraSources` and `reportTo`.
`true` MUST enable the policy with sku's default directives and no `report-to` directive.
A policy that is omitted MUST be disabled.
Neither policy MUST inherit values from the other.

#### Scenario: Enforced policy only

- **WHEN** an SSR app sets `csp: { enforced: true }`
- **THEN** the response includes a `Content-Security-Policy` header without a `report-to` directive
- **AND** the response does not include a `Content-Security-Policy-Report-Only` header

#### Scenario: Report-Only policy only

- **WHEN** an SSR app sets `csp: { reportOnly: true }`
- **THEN** the response includes a `Content-Security-Policy-Report-Only` header
- **AND** the response does not include a `Content-Security-Policy` header

#### Scenario: Policies do not inherit

- **WHEN** an SSR app sets `csp: { enforced: { extraSources: { 'connect-src': ['https://browser-intake-datadoghq.com'] } }, reportOnly: true }`
- **THEN** the `Content-Security-Policy-Report-Only` header does not contain `https://browser-intake-datadoghq.com`

### Requirement: SSR CSP directives are extensible per directive

For SSR apps, sku MUST append each policy's `extraSources` to the matching directive of that policy.
A supported directive that sku does not emit by default MUST be emitted as `'self'` followed by the configured sources.
Sku MUST keep its own sources for every directive, including `script-src` nonces and hashes, and MUST NOT add duplicates.

#### Scenario: Extra connect-src host

- **WHEN** an SSR app sets `csp: { enforced: { extraSources: { 'connect-src': ['https://browser-intake-datadoghq.com'] } } }`
- **THEN** the production `Content-Security-Policy` header contains `connect-src 'self' https://browser-intake-datadoghq.com`
- **AND** in development the directive still includes `ws: wss:`

#### Scenario: Extra script-src host

- **WHEN** an SSR app sets `extraSources: { 'script-src': ['https://cdn.example.com'] }` on a policy
- **THEN** that policy's `script-src` directive includes `https://cdn.example.com` alongside sku's `'self'`, hashes and any requested nonce

#### Scenario: Directive not emitted by default

- **WHEN** an SSR app sets `extraSources: { 'frame-src': ['https://www.youtube.com'] }` on a policy
- **THEN** that policy contains `frame-src 'self' https://www.youtube.com`

#### Scenario: Each policy uses its own extras

- **WHEN** an SSR app sets different `extraSources` on `enforced` and `reportOnly`
- **THEN** each header contains only its own policy's extra sources

#### Scenario: No extra sources leave the policy unchanged

- **WHEN** an SSR app sets `csp: { enforced: true }`
- **THEN** the `Content-Security-Policy` header is identical to the one generated by `cspEnabled: true` before this change

### Requirement: SSR report-to is a URL

Each policy's `reportTo` MUST be an absolute `http:` or `https:` URL.
Sku MUST name the enforced policy's endpoint `csp` and the Report-Only policy's endpoint `csp-report-only`.
Sku MUST add `report-to <name>` to each policy that sets `reportTo`, and MUST emit a `Reporting-Endpoints` header with an entry for each of those policies.

#### Scenario: Enforced report-to

- **WHEN** an SSR app sets `csp: { enforced: { reportTo: 'https://csp.example.com/report' } }`
- **THEN** the `Content-Security-Policy` header contains `report-to csp`
- **AND** the response includes `Reporting-Endpoints: csp="https://csp.example.com/report"`

#### Scenario: Both policies report

- **WHEN** both policies set `reportTo: 'https://csp.example.com/report'`
- **THEN** the response includes `Reporting-Endpoints: csp="https://csp.example.com/report", csp-report-only="https://csp.example.com/report"`

#### Scenario: Endpoint name instead of a URL

- **WHEN** an SSR app sets `reportTo: 'csp'` on a policy
- **THEN** sku reports a config validation error

### Requirement: Invalid extra sources are rejected

The supported directives are `script-src`, `style-src`, `img-src`, `font-src`, `connect-src`, `frame-src`, `media-src`, `worker-src`, `manifest-src` and `form-action`.

Sku MUST fail config validation when a policy's `extraSources` contains an unsupported directive name, a quoted source (such as `'unsafe-inline'`, a nonce or a hash), a bare `*`, or a scheme-only source (such as `https:`) under `script-src`.

#### Scenario: Unsupported directive

- **WHEN** a policy sets `extraSources: { 'default-src': ['https://example.com'] }`
- **THEN** sku reports a config validation error

#### Scenario: Keyword source

- **WHEN** a policy sets `extraSources: { 'style-src': ["'unsafe-eval'"] }`
- **THEN** sku reports a config validation error

#### Scenario: Scheme in script-src

- **WHEN** a policy sets `extraSources: { 'script-src': ['https:'] }`
- **THEN** sku reports a config validation error

#### Scenario: Scheme outside script-src

- **WHEN** a policy sets `extraSources: { 'worker-src': ['blob:'] }`
- **THEN** config validation passes

### Requirement: CSP options match the build type

Sku MUST fail config validation when an SSR app sets any of `cspEnabled`, `cspExtraScriptSrcHosts`, `cspReportOnlyEnabled`, `cspReportOnlyExtraScriptSrcHosts`, `cspReportTo`, `cspReportOnlyReportTo` or `cspDelivery`, or when a static Vite or webpack app sets `csp`.
Each error MUST name the option to use instead.

#### Scenario: SSR app sets a flat CSP option

- **WHEN** an SSR app sets `cspExtraScriptSrcHosts`
- **THEN** sku reports a config validation error that points to `csp.enforced.extraSources['script-src']`

#### Scenario: Static app sets csp

- **WHEN** a static Vite app sets `csp`
- **THEN** sku reports a config validation error that points to the flat `csp*` options
