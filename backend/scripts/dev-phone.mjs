import http from "node:http";
import { spawn } from "node:child_process";

const lanHost = process.env.LAN_HOST ?? "192.168.68.50";
const port = Number(process.env.PORT ?? "8787");
const targetHost = "127.0.0.1";

const wrangler = spawn(
  "npx",
  [
    "wrangler",
    "dev",
    "--local",
    "--ip",
    targetHost,
    "--port",
    String(port),
  ],
  { stdio: "inherit" },
);

const proxy = http.createServer((clientReq, clientRes) => {
  const upstreamReq = http.request(
    {
      hostname: targetHost,
      port,
      method: clientReq.method,
      path: clientReq.url,
      headers: {
        ...clientReq.headers,
        host: `${targetHost}:${port}`,
      },
    },
    (upstreamRes) => {
      clientRes.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(clientRes);
    },
  );

  upstreamReq.on("error", (error) => {
    clientRes.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    clientRes.end(`Backend dev server is not ready: ${error.message}`);
  });

  clientReq.pipe(upstreamReq);
});

proxy.listen(port, lanHost, () => {
  console.log(`Phone dev proxy ready on http://${lanHost}:${port}`);
  console.log(`Forwarding to Wrangler on http://${targetHost}:${port}`);
});

const shutdown = () => {
  proxy.close();
  wrangler.kill("SIGTERM");
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
wrangler.on("exit", (code) => process.exit(code ?? 0));
