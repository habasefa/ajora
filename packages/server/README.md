# @ajora/server

**Runs your AI agents, streams their answers and keeps every chat private to its user.** The server for
[`@ajora/react-native`](https://www.npmjs.com/package/@ajora/react-native), and for any other
[AG-UI](https://docs.ag-ui.com/) client.

[Server guide](https://github.com/habasefa/ajora/blob/master/docs/server.md) ·
[All documentation](https://github.com/habasefa/ajora/blob/master/docs/README.md) ·
[Changelog](https://github.com/habasefa/ajora/blob/master/packages/server/CHANGELOG.md)

- **Your agent:** one made with Mastra, one behind an AG-UI endpoint, or your own code.
- **Sign-in is required.** A chat belongs to the user who started it.
- **An answer does not depend on the connection.** It is written to the end, and an app that comes back joins it where it stopped.
- **The user stays in charge.** The agent can stop and ask, and goes on with the answer.
- **It is a library.** Mount it in Express, or anywhere that takes a web `Request` and returns a `Response`.

## Quick start

In an Expo app, `npx ajora init --server` creates all of this. By hand, with Node.js 22 or newer:

```bash
npm install @ajora/server @ag-ui/client @ag-ui/core rxjs zod express
```

```ts
import {
  AjoraRuntime,
  createAjoraHandler,
  jwtAuth,
  toExpress,
} from "@ajora/server";
import { MastraAgent } from "@ajora/server/mastra";
import express from "express";

const runtime = new AjoraRuntime({
  // Or any function that returns `{ id }` for a request, or null.
  authenticate: jwtAuth({ secret: process.env.JWT_SECRET! }),
  agents: { default: new MastraAgent({ agent: myMastraAgent }) },
});

const basePath = "/api/ajora";
const app = express();
app.use(basePath, toExpress(createAjoraHandler(runtime, { basePath })));
app.listen(3000);
```

For a first try on your own computer, `allowAnonymousInDevelopment: true` takes the place of `authenticate`. It is refused unless
`NODE_ENV` is `development` or `test`.

To check that it answers, run this in the folder of your app:

```bash
npx ajora doctor --url http://localhost:3000/api/ajora --chat
```

## Before you go live

- **Keep the chats.** Without a `runner` they are in memory, and gone after a restart. Add
  [`@ajora/postgres`](https://www.npmjs.com/package/@ajora/postgres).
- **Turn off buffering** in the proxy in front of it, or answers arrive all at once.
  [Settings for nginx](https://github.com/habasefa/ajora/blob/master/docs/server.md#behind-a-proxy).
- **Say which images are yours.** The server downloads them itself, so it refuses all until it has a
  [policy](https://github.com/habasefa/ajora/blob/master/docs/attachments.md#2-say-which-files-the-server-may-read).

## Guides

| Guide                                                                                                              | What it covers                                                   |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| [Server](https://github.com/habasefa/ajora/blob/master/docs/server.md)                                             | Agents, Mastra, sign-in, options, routes, proxies, older clients |
| [Postgres](https://github.com/habasefa/ajora/blob/master/docs/postgres.md)                                         | Tables, several servers, limits, billing, titles                 |
| [Approvals](https://github.com/habasefa/ajora/blob/master/docs/approvals.md)                                       | Tools that ask the user first                                    |
| [Attachments](https://github.com/habasefa/ajora/blob/master/docs/attachments.md)                                   | Photos, from the picker to the model                             |
| [Voice](https://github.com/habasefa/ajora/blob/master/docs/voice.md)                                               | Turning speech into text                                         |
| [Errors](https://github.com/habasefa/ajora/blob/master/docs/error-handling.md#send-useful-errors-from-your-server) | What to send so that the app can explain it                      |

## License

[MIT](https://github.com/habasefa/ajora/blob/master/LICENSE) © [Habtamu Asefa](https://github.com/habasefa)
