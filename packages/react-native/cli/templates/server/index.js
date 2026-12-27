import { AjoraRuntime, createAjoraHandler, toExpress } from "@ajora/server";
import express from "express";
import { EchoAgent } from "./agent.js";

const basePath = "/api/ajora";
const port = Number(process.env.PORT ?? 3000);

const runtime = new AjoraRuntime({
  // Lets everyone in on your own computer. Before you put the server online,
  // replace it with `authenticate`, which finds the user of a request:
  // https://github.com/habasefa/ajora/blob/master/docs/server.md#sign-in
  allowAnonymousInDevelopment: true,
  agents: { default: new EchoAgent() },
  // Chats are kept in memory, until the server stops. `@ajora/postgres` keeps
  // them for good.
});

const app = express();
app.use(basePath, toExpress(createAjoraHandler(runtime, { basePath })));
app.listen(port, () => {
  console.log(`Ajora is at http://localhost:${port}${basePath}`);
});
