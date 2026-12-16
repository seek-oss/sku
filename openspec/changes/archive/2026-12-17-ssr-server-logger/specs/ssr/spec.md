# Spec Delta

## ADDED Requirements

### Requirement: Server-entry logger receives readiness state transitions

When the server entry configures `logger`, `sku start` and the production server MUST emit readiness state transitions via `logger.info` with `{ previous, next }` fields and the transition message instead of writing to `console.info`.

#### Scenario: Startup transition to ready

- **WHEN** a server starts with a configured `logger`
- **AND** `onListen` completes
- **THEN** `logger.info` is called with `{ previous: 'starting', next: 'ready' }` and `'readiness starting -> ready'`
- **AND** `console.info` is not called for that transition

#### Scenario: Shutdown transition to draining

- **WHEN** a running server with a configured `logger` receives `SIGTERM` or `SIGINT`
- **THEN** `logger.info` is called with `{ previous: 'ready', next: 'draining' }` and `'readiness ready -> draining'`
- **AND** `console.info` is not called for that transition

### Requirement: Server-entry logger receives server runtime errors

When the server entry configures `logger`, sku MUST emit production shutdown errors and React render stream errors via `logger.error` with `{ error }` and a message instead of writing to `console.error`.

#### Scenario: Production shutdown hook fails

- **WHEN** `onShutdown` throws or rejects during production shutdown with a configured `logger`
- **THEN** `logger.error` is called with `{ error }` and a non-empty message
- **AND** `console.error` is not called
- **AND** the process still exits with code 1

#### Scenario: Logger throws while reporting a shutdown error

- **WHEN** `onShutdown` fails during production shutdown
- **AND** `logger.error` throws synchronously
- **THEN** the shutdown deadline timer is still cleared
- **AND** the process still exits with code 1 without waiting for the shutdown deadline

#### Scenario: React render stream error

- **WHEN** React reports a render stream error on a server configured with `logger`
- **THEN** `logger.error` is called with `{ error }` and a non-empty message
- **AND** `console.error` is not called

### Requirement: Server runtime logging falls back to console when logger is omitted

When the server entry omits `logger`, `sku start` and the production server MUST log readiness transitions with `console.info` and shutdown and render stream errors with `console.error`.

#### Scenario: Readiness transition without logger

- **WHEN** a server starts without a configured `logger`
- **THEN** readiness transitions are written with `console.info`

#### Scenario: Shutdown or render stream error without logger

- **WHEN** a shutdown error or React render stream error occurs without a configured `logger`
- **THEN** the error is written with `console.error`
