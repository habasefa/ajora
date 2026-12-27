# Server

`@ajora/server` runs your agents, streams their answers and keeps every chat
private to its user. It is a library, not a service: you mount it in your own Node
server and sign users in the way you already do.

You need Node.js 22 or newer.

## A server to start from

`npx ajora init --server` creates this for you, with an agent that repeats what you
write. By hand:

```bash
npm install @ajora/server @ag-ui/client @ag-ui/core rxjs zod express
```

```ts
import { HttpAgent } from "@ag-ui/client";
import {
  AjoraRuntime,
  createAjoraHandler,
  jwtAuth,
  toExpress,
} from "@ajora/server";
import express from "express";

const runtime = new AjoraRuntime({
  authenticate: jwtAuth({ secret: process.env.JWT_SECRET! }),
  agents: { default: new HttpAgent({ url: "http://localhost:8000/agent" }) },
});

const basePath = "/api/ajora";
const app = express();
app.use(basePath, toExpress(createAjoraHandler(runtime, { basePath })));
app.listen(3000);
```

The address for the app is then `http://<your computer>:3000/api/ajora`.

Chats are kept in memory until you add a runner. Before you go live, add
[Postgres](postgres.md).

## Agents

`agents` maps the IDs that the app uses to agents. `default` is the one that a chat
without an `agentId` talks to. Each value is an AG-UI agent:

| You have                             | Use                                                         |
| ------------------------------------ | ----------------------------------------------------------- |
| An agent made with [Mastra](#mastra) | `MastraAgent` from `@ajora/server/mastra`                   |
| An agent behind an AG-UI endpoint    | `HttpAgent` from `@ag-ui/client`                            |
| Your own code                        | A class that extends `AbstractAgent` and emits AG-UI events |

For your own code, start from the
[demo agent](../example-server/demo-agent.ts): it streams text, calls tools, asks
for approval, lists sources and fails on purpose, all without a model.

### Mastra

`MastraAgent` runs any Mastra 1.x agent from 1.4 on, in this process or behind HTTP:

```ts
import { AjoraRuntime } from "@ajora/server";
import { MastraAgent } from "@ajora/server/mastra";
import { Agent } from "@mastra/core/agent";

const assistant = new Agent({
  id: "assistant",
  name: "Assistant",
  instructions: "You help people plan trips. Keep answers short.",
  model: "openai/gpt-4o-mini",
});

export const runtime = new AjoraRuntime({
  authenticate,
  agents: {
    default: new MastraAgent({ agent: assistant, sendReasoning: true }),
  },
});
```

Ajora keeps the chat, so the agent needs no memory of its own.

<!-- props of MastraAgentConfig -->

| Option           | What it does                                                                    |
| ---------------- | ------------------------------------------------------------------------------- |
| `agent`          | The Mastra agent                                                                |
| `sendReasoning`  | Also sends what the model was thinking, when its provider says so               |
| `sendSubagents`  | Also sends what subagents say and do. Without it, the app sees one tool call    |
| `maxSteps`       | Model calls per answer, 8 by default. The last one gets no tools, so it answers |
| `maxToolSteps`   | Stops offering tools after this many steps. `maxSteps - 1` by default           |
| `modelSettings`  | Passed to the model with every call, for example `maxOutputTokens`              |
| `requestContext` | Copied for every run                                                            |
| `images`         | Which image URLs may be downloaded. See [Attachments](attachments.md)           |

A tool that needs approval, or that calls `suspend`, ends the run with a question for
the user. [Approvals](approvals.md) explains both sides. Mastra keeps the waiting
call, so register the agent with a `Mastra` instance that has storage, shared by all
your servers. Without it such a run fails.

A tool can return an image as AG-UI content parts, such as
`[{ type: "image", source: { type: "url", value, mimeType } }]`. Use Mastra's
`toModelOutput` to show it to the model as well.

## Sign-in

Every request is authenticated before anything else in it is read. `authenticate`
gets the web `Request` and returns the user, or `null`:

```ts
import type { Authenticate } from "@ajora/server";

declare function findSession(id: string): Promise<{ userId: string } | null>;

export const authenticateWithSession: Authenticate = async (request) => {
  const id = request.headers.get("x-session-id");
  const session = id ? await findSession(id) : null;
  return session ? { id: session.userId } : null;
};
```

`jwtAuth` does this for `Authorization: Bearer <JWT>`:

<!-- props of JwtAuthOptions -->

| Option       | Default     | What it does                                                                     |
| ------------ | ----------- | -------------------------------------------------------------------------------- |
| `secret`     | required    | The secret or public key that verifies your access tokens                        |
| `algorithms` | `["HS256"]` | Accepted algorithms                                                              |
| `issuer`     | not checked | Expected `iss`                                                                   |
| `audience`   | not checked | Expected `aud`                                                                   |
| `getUserId`  | `sub`       | Reads the user's ID. Return nothing to refuse the token, such as a refresh token |

- **Without `authenticate`, the server does not start.** For a first try on your own
  computer, set `allowAnonymousInDevelopment: true`. It is refused unless `NODE_ENV`
  is `development` or `test`, and everyone then shares the same chats.
- **A chat belongs to the user who started it.** The ID that `authenticate` returns
  is stored with it. Everyone else is refused.
- **Instructions from the app are ignored.** System messages in a request are
  dropped: what the agent is told belongs on the server.

## Options

<!-- props of AjoraRuntimeOptions -->

| `AjoraRuntime`                | What it does                                                                                                                        |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `authenticate`                | Says who is asking. Required                                                                                                        |
| `agents`                      | At least one agent, by ID                                                                                                           |
| `runner`                      | Where chats live. In memory by default; see [Postgres](postgres.md)                                                                 |
| `models`                      | Models that the app may show in its picker: `{ id, name, provider }`                                                                |
| `extraData`                   | Anything else that signed-in apps should get from `GET /info`                                                                       |
| `transcriptionService`        | Writes down speech for [voice input](voice.md)                                                                                      |
| `forwardHeadersToAgents`      | Sends the caller's `Authorization` and `x-*` headers to agents on other servers. Only for servers you trust with your users' tokens |
| `allowAnonymousInDevelopment` | Turns sign-in off on a developer's computer                                                                                         |

<!-- props of HandlerOptions -->

| `createAjoraHandler` | What it does                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `basePath`           | Where the server is mounted                                                                     |
| `maxBodyBytes`       | Largest JSON request, 4 MB by default                                                           |
| `aliases`            | Other full paths under which installed apps call a route, such as `{ "/v1/chats": "/threads" }` |
| `threadDetails`      | Fields that installed apps send beside a thread's `title` instead of in its `metadata`          |

An alias outside `basePath` only works if the handler gets those requests too. Mount
it with `app.use(toExpress(handler))`, without a path.

## Without Express

`createAjoraHandler` returns `(request: Request) => Promise<Response>`, so it runs in
any Node framework with web-standard handlers. In a Next.js route, for example:

```ts
import { createAjoraHandler } from "@ajora/server";

const handler = createAjoraHandler(runtime, { basePath: "/api/ajora" });

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST };
```

An answer goes on while the app is away, so the process has to stay alive between
requests. On platforms that freeze or end it with the response, an interrupted answer
is lost.

The handler sends no CORS headers, because apps do not need them. For a web page on
another origin, put your own `cors()` with a list of origins in front.

## Routes

All of them are below `basePath`. The app calls them for you.

| Route                                 | What it does                                               |
| ------------------------------------- | ---------------------------------------------------------- |
| `GET /info`                           | Agents, models and version                                 |
| `POST /agent/:agentId/run`            | Starts an answer and streams it                            |
| `POST /agent/:agentId/connect`        | Joins an answer that is being written                      |
| `POST /agent/:agentId/stop/:threadId` | Stops it                                                   |
| `POST /agent/:agentId/history`        | A page of messages. `threadId`, `beforeMessageId`, `limit` |
| `GET /threads`                        | The user's chats, last used first. `limit`, `cursor`       |
| `POST /threads`                       | Creates one. `id`, `title`, `metadata`                     |
| `GET /threads/:id`                    | One chat                                                   |
| `PATCH /threads/:id`                  | Changes `title`, adds to `metadata`                        |
| `DELETE /threads/:id`                 | Deletes it with all its messages                           |
| `POST /transcribe`                    | Turns speech into text                                     |

[Threads and history](threads.md) shows how to use the thread routes from the app.

## Behind a proxy

Answers are streamed as server-sent events, with a heartbeat every 15 seconds. A proxy
that buffers or compresses them makes the answer arrive all at once. The server sends
`Cache-Control: no-cache, no-transform`; if that is not enough, turn buffering off. In
nginx:

```nginx
location /api/ajora/ {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_buffering off;
  proxy_read_timeout 60s;
}
```

`npx ajora doctor --url https://example.com/api/ajora --chat` sends a message and says
whether the answer arrives word by word. For a server with sign-in, put a user's token
in `AJORA_TOKEN`.

## AG-UI versions

The server is built on AG-UI 1.x. Apps and agents from before 1.0 work too, also in the
same chat. They do not know the newer formats, so they get less:

- a short note in place of media in tool results;
- nothing of what subagents say and do, only the result of the call that started them;
- no questions: the run ends, and the user's next message goes on without the tool.

A client of your own gets the 1.0 formats when it sends `protocolVersion`, also with
history requests.

## Next

- [Keep chats in Postgres](postgres.md), with limits, billing and titles.
- [Ask the user before something happens](approvals.md).
- [Send errors that the app understands](error-handling.md#send-useful-errors-from-your-server).
