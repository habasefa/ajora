# Changelog

All notable changes to `@ajora/postgres` will be documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [1.0.3] - 2027-01-01

### Compatibility

- Released alongside the React Native mention update. No runtime or schema changes.

## [1.0.2] - 2026-12-27

### Documentation

- A new README and a [guide](../../docs/postgres.md). Nothing in the code changed.

## [1.0.1] - 2026-12-27

The first stable release, for `@ajora/server` 1.x. The tables did not change. 1.0.0
was withdrawn.

### Fixed

- A question that the user edited is stored with its new text.

## [0.3.0] - 2026-12-27

### Changed

- Needs `@ajora/server` 0.3.

### Fixed

- An answer that was regenerated is replaced in the stored chat. Before, opening
  the chat again showed both answers. A new attempt that produces nothing leaves
  the old answer in place.

## [0.1.2] - 2026-12-26

### Added

- `fallbackMessage` receives the run and may return nothing, so that only apps
  too old to show an error are sent a text in its place.

## [0.1.1] - 2026-12-25

- The npm page links to the source. No change to the code.

## [0.1.0] - 2026-12-25

First release: chats kept in Postgres for `@ajora/server`.
