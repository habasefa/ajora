import { randomUUID } from "node:crypto";

const TIMEOUT_MS = 10_000;
const ANSWER_TIMEOUT_MS = 60_000;

/** Whether the app can reach its server, sign in there, and get an answer. */
export async function checkServer({ url, token, chat, isDemo }) {
  const id = "server";
  const result = (status, message, fix) => ({ id, status, message, fix });
  if (!url) {
    return isDemo
      ? result("ok", "The chat is a demo, without a server")
      : result(
          "warning",
          "No server was checked",
          "Pass --url, or set EXPO_PUBLIC_AJORA_URL in .env.local",
        );
  }
  if (!URL.canParse(url)) {
    return result("failed", `"${url}" is not a complete address`, "Write it like https://example.com/api/ajora");
  }

  const base = url.replace(/\/$/, "");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  let response;
  try {
    response = await fetch(`${base}/info`, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    return result(
      "failed",
      `${base} does not answer (${error.cause?.code ?? error.name})`,
      "Start the server, and check the address and port",
    );
  }
  if (response.status === 401 || response.status === 403) {
    return token
      ? result("failed", "The server refuses the token in AJORA_TOKEN", "Use the access token of a signed-in user, as the app gets it from getToken")
      : result("ok", "The server answers and asks for sign-in. Set AJORA_TOKEN to check further");
  }
  const info = await response.json().catch(() => undefined);
  if (!response.ok || !info?.agents) {
    return result(
      "failed",
      `${base}/info is not an Ajora server (HTTP ${response.status})`,
      "The address must include the base path, for example /api/ajora",
    );
  }
  const agents = Object.keys(info.agents);
  if (agents.length === 0) {
    return result("failed", "The server has no agents", "Pass agents to AjoraRuntime");
  }

  const checks = [result("ok", `The server has ${agents.length === 1 ? "the agent" : "the agents"} ${agents.join(", ")}`)];
  if (!agents.includes("default")) {
    checks.push(
      result("warning", 'No agent is called "default"', `Pass agentId="${agents[0]}" to the chat`),
    );
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)\b/.test(base)) {
    checks.push(
      result(
        "warning",
        "localhost is the phone itself on a real device, and on Android emulators",
        "Use your computer's address in the network, or run: adb reverse tcp:3000 tcp:3000 (with your port)",
      ),
    );
  }
  if (chat) {
    const agent = agents.includes("default") ? "default" : agents[0];
    checks.push(await checkAnswer(base, headers, agent));
  }
  return checks;
}

async function checkAnswer(base, headers, agent) {
  const id = "answer";
  const threadId = randomUUID();
  const failed = (message, fix) => ({ id, status: "failed", message, fix });
  let text = "";
  /** When text arrived. */
  const arrivals = [];
  try {
    const response = await fetch(`${base}/agent/${encodeURIComponent(agent)}/run`, {
      method: "POST",
      headers: { ...headers, Accept: "text/event-stream" },
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
      body: JSON.stringify({
        threadId,
        runId: randomUUID(),
        messages: [{ id: randomUUID(), role: "user", content: "Hello" }],
        state: {},
        tools: [],
        context: [],
        forwardedProps: {},
      }),
    });
    if (!response.ok) {
      return failed(`The agent refused "Hello" (HTTP ${response.status})`, "Look at the server's log");
    }
    const decoder = new TextDecoder();
    let rest = "";
    for await (const bytes of response.body) {
      rest += decoder.decode(bytes, { stream: true });
      const lines = rest.split("\n");
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const event = JSON.parse(line.slice(5));
        if (event.type === "RUN_ERROR") {
          return failed(`The agent failed: ${event.message}`, "Look at the server's log");
        }
        if (/^TEXT_MESSAGE_(CONTENT|CHUNK)$/.test(event.type) && event.delta) {
          text += event.delta;
          arrivals.push(Date.now());
        }
      }
    }
  } catch (error) {
    return failed(`The answer broke off (${error.cause?.code ?? error.name})`, "Look at the server's log, and at the time limits of a proxy in front of it");
  }
  if (!text) {
    return failed("The agent answered without any text", "Send TEXT_MESSAGE events from your agent");
  }
  const spread = arrivals.at(-1) - arrivals[0];
  if (arrivals.length > 5 && spread < 5) {
    return {
      id,
      status: "warning",
      message: "The answer arrives all at once instead of word by word",
      fix: "Turn off buffering and compression in the proxy in front of the server (nginx: proxy_buffering off)",
    };
  }
  return { id, status: "ok", message: "The agent answers, word by word" };
}
