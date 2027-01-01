# Changelog

All notable changes to `@ajora/server` will be documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [1.0.3] - 2027-01-01

### Compatibility

- Released alongside the React Native mention update. No runtime or schema changes.

## [1.0.2] - 2026-12-27

### Documentation

- A new README and a [guide](../../docs/server.md). Nothing in the code changed.

## [1.0.1] - 2026-12-27

The first stable release. Nothing breaks when you update from 0.3.0, and apps with
older versions of `@ajora/react-native` keep working. 1.0.0 was withdrawn.

### Added

- A question that the user edited is stored with its new text. Before, opening the
  chat again showed the old one.
- `MastraAgent` sends the sources of an answer, for apps from 1.0.1 on.

### Fixed

- Activity messages, such as cards, are stored with the chat. Clients from before
  AG-UI 1.0 do not get them, because they cannot show them.

## [0.3.0] - 2026-12-27

### Added

- The history for AG-UI 1.x clients says when reasoning began and ended, in the
  `metadata` of the message.

### Changed

- A stream starts with a heartbeat, so that the app knows to expect them and
  notices a dead connection.

### Fixed

- An answer that was regenerated is replaced in the stored chat. Before, opening
  the chat again showed both answers. A new attempt that produces nothing leaves
  the old answer in place.

## [0.1.2] - 2026-12-26

### Fixed

- Proxies are told not to compress answers. Compression could hold back the end
  of a large event, such as a tool result, until the next event came.
- A client that leaves before its answer starts no longer causes the error
  `ERR_STREAM_UNABLE_TO_PIPE`.

## [0.1.1] - 2026-12-25

- The npm page links to the source, and the guide names `@ajora/react-native`.
  No change to the code.

## [0.1.0] - 2026-12-25

First release: the server for `@ajora/react-native`.
