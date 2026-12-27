# Postgres

`@ajora/postgres` keeps chats in your Postgres database. They survive a restart, and as
many servers as you run can share them.

```bash
npm install @ajora/postgres
```

```ts
import { PostgresAgentRunner } from "@ajora/postgres";
import { AjoraRuntime, createAjoraHandler, toExpress } from "@ajora/server";
import express from "express";

const runner = new PostgresAgentRunner({
  connectionString: process.env.DATABASE_URL!,
});
await runner.migrate();

const runtime = new AjoraRuntime({ authenticate, agents, runner });

const app = express();
app.use(
  "/api/ajora",
  toExpress(createAjoraHandler(runtime, { basePath: "/api/ajora" })),
);
const server = app.listen(3000);

process.once("SIGTERM", async () => {
  await runner.shutdown();
  server.close();
});
```

`shutdown()` saves the answers that are being written and frees their chats. It takes
up to 8 seconds, so that it fits into the 10 seconds that Docker waits.

## Tables

`migrate()` creates or updates the tables, all of it or nothing. It can run at every
start, also from several servers at once. It stops if a table of that name already
belongs to another program.

Their names start with `ajora_`. Choose another `tablePrefix` to keep two installations
in one database.

| Table                   | What is in it                                          |
| ----------------------- | ------------------------------------------------------ |
| `ajora_threads`         | One row for each chat, with its owner and title        |
| `ajora_agent_runs`      | Every finished answer, with its events                 |
| `ajora_thread_messages` | The messages, ready to be read page by page            |
| `ajora_thread_contexts` | What the model is sent of the conversation             |
| `ajora_run_state`       | Which server is answering which chat                   |
| `ajora_run_events`      | What answers in progress have said. Deleted afterwards |
| `ajora_schema_version`  | Which migrations have run                              |

Read them if you like, but write through the [thread routes](server.md#routes):
the columns can change with any version.

## Several servers

An answer can be stopped and rejoined from any server, whichever is writing it. While it
does, it holds the chat with a lease of 60 seconds that it keeps renewing. If the server
dies, the lease runs out, the chat is free again, and what the answer had said until then
is kept.

Two questions in one chat at the same time are not possible: the second gets a 409 with
the code `THREAD_ALREADY_RUNNING`.

## Options

<!-- props of PostgresAgentRunnerOptions -->

| Option               | What it does                                                                         |
| -------------------- | ------------------------------------------------------------------------------------ |
| `connectionString`   | Opens a pool of its own                                                              |
| `pool`               | Uses a `pg` pool of yours instead. `shutdown()` leaves it open                       |
| `tablePrefix`        | Start of every table name, `ajora_` by default                                       |
| `contextTokenBudget` | How much of the conversation the model is sent, 32,000 tokens by default             |
| `images`             | Required to accept photos. See [Attachments](attachments.md)                         |
| `generateTitle`      | Names a new chat from its first question, while the answer is written                |
| `hooks`              | Your own rules, below                                                                |
| `fallbackMessage`    | A text for apps too old to show an error, when an answer fails before its first word |

## Limits, billing and moderation

`hooks` are where your own rules go. This one allows 20 answers a day, and counts an
answer in the same transaction that stores it:

```ts
import { EventType } from "@ag-ui/client";
import { PostgresAgentRunner } from "@ajora/postgres";
import { randomUUID } from "node:crypto";

declare function answersToday(userId: string): Promise<number>;

const runner = new PostgresAgentRunner({
  connectionString: process.env.DATABASE_URL!,
  hooks: {
    beforeRun: async ({ user, threadId, runId, stateless }) => {
      if (stateless || (await answersToday(user.id)) < 20) {
        return { allowed: true };
      }
      const messageId = randomUUID();
      return {
        allowed: false,
        events: [
          { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
          {
            type: EventType.TEXT_MESSAGE_CONTENT,
            messageId,
            delta: "That was your last answer for today.",
          },
          { type: EventType.TEXT_MESSAGE_END, messageId },
          { type: EventType.RUN_FINISHED, threadId, runId },
        ],
      };
    },
    onSave: async (client, { user, runId }) => {
      await client.query(
        "INSERT INTO usage (user_id, run_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [user.id, runId],
      );
    },
  },
});
```

<!-- props of RunnerHooks -->

| Hook              | When it runs                                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `beforeRun`       | Before the model is called. If it throws, the run is refused. It may return `finish`, called once when the run is over            |
| `prepareMessages` | When messages go to the model or to the app, for example to sign the URLs of attachments. The stored messages stay as they are    |
| `onSave`          | In the transaction that stores a finished answer. If it throws, the answer is not stored. It can run again when a save is retried |

`stateless` runs are requests that nothing is stored for, such as suggestions.

## Titles

```ts
import { PostgresAgentRunner } from "@ajora/postgres";

declare function summarize(text: string): Promise<string>;

const runner = new PostgresAgentRunner({
  connectionString: process.env.DATABASE_URL!,
  generateTitle: async ({ content }) => {
    const text = typeof content === "string" ? content : "";
    return text ? { title: await summarize(text) } : null;
  },
});
```

Without it, a chat is called "New Chat" until the app gives it a title.

## Another database

Extend `AgentRunner` from `@ajora/server`. The parts that every runner needs, such as
building what the model is sent and ending an answer properly, are in
`@ajora/server/runner`. A new runner has to pass
[the tests that say what a runner does](../tests/runner-contract.ts).
