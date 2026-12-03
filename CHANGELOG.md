# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- First version of the Computherm integration, created from the Gladys JavaScript template.
- Computherm B Series Wi-Fi thermostats through the Computherm cloud: temperature, target temperature (command) and heating state, one device per serial number.
- Scene triggers `heating_changed` and `went_offline`, scene actions `set_target_temperature`, `set_mode` and `refresh_thermostats`, and the `thermostats` dashboard widget.
- "Test the account" action, account configuration (e-mail and secret password), and English, French, German and Spanish texts and documentation.
- Hand-drawn cover image.

### Changed

- Manifest declares the `cloud` transport only, with real descriptions in four languages.

### Removed

- Demo devices, the Open-Meteo weather example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-computherm/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-computherm/releases/tag/v1.1.0
