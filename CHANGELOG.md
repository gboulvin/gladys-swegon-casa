# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-11

## [1.1.0] - 2026-12-11

### Added

- First version of the Swegon CASA integration: local Modbus TCP link to the unit (temperatures, CO2, humidity, fan speeds, bypass, defrost, service hours), with fan mode, temperature setpoint and fireplace commands.
- Scene triggers (fan mode changed, defrost started, service due), scene actions (set fan mode, set temperature, fireplace function, refresh) and a dashboard widget.
- Configuration check button, documentation in English, French, German and Spanish, and a cover image.

### Removed

- The template demo devices and the Open-Meteo example.

[Unreleased]: https://github.com/gboulvin/gladys-swegon-casa/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-swegon-casa/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-swegon-casa/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-swegon-casa/releases/tag/v1.1.0
