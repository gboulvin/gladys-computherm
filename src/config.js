// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module normalizes the received object so the rest of the
// code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Mirrors the `default` values of the manifest `config_schema` (the account
// has none: the user must enter it).
export const DEFAULT_CONFIG = {};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
  };
}
