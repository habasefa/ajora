# @ajora/postgres

**Keeps the chats of [`@ajora/server`](https://www.npmjs.com/package/@ajora/server) in Postgres, shared by as many servers as you run.**

[Postgres guide](https://github.com/habasefa/ajora/blob/master/docs/postgres.md) ·
[All documentation](https://github.com/habasefa/ajora/blob/master/docs/README.md) ·
[Changelog](https://github.com/habasefa/ajora/blob/master/packages/postgres/CHANGELOG.md)

- **Any server can go on.** An answer can be stopped and rejoined from each of them.
- **A server may die.** Its chats are free again within a minute, and what an answer had said is kept.
- **Your rules, in your transaction.** Hooks for limits, billing and moderation. What `onSave` writes is stored with the answer or not
  at all.
- **It creates its own tables**, and stops if one of that name belongs to another program.

## Quick start

With Node.js 22 or newer:

```bash
npm install @ajora/server @ajora/postgres @ag-ui/client @ag-ui/core rxjs zod
```

```ts
import { PostgresAgentRunner } from "@ajora/postgres";
import { AjoraRuntime } from "@ajora/server";

const runner = new PostgresAgentRunner({
  connectionString: process.env.DATABASE_URL!,
});
await runner.migrate(); // Can run at every start

export const runtime = new AjoraRuntime({ authenticate, agents, runner });

process.once("SIGTERM", async () => {
  // Saves the answers being written, and frees their chats.
  await runner.shutdown();
  process.exit(0);
});
```

[The guide](https://github.com/habasefa/ajora/blob/master/docs/postgres.md) has the options, the hooks with an example for a daily limit, titles, and what is in each table.

## License

[MIT](https://github.com/habasefa/ajora/blob/master/LICENSE) © [Habtamu Asefa](https://github.com/habasefa)
