import { Hono } from "hono";
import { cors } from "hono/cors";
import { trpcServer } from "@hono/trpc-server";
import { appRouter } from "./routers";
import type { Env, Context } from "./types";
import { createAuth, type AuthInstance } from "./lib/auth";
import { getAuthTrustedOrigins } from "./lib/auth-env";

const app = new Hono<{ Bindings: Env; Variables: { auth: AuthInstance } }>();

const getAllowedCorsOrigin = (origin: string, env?: Env) => {
  if (!origin) return null;

  return getAuthTrustedOrigins(env).some((trustedOrigin) => {
    try {
      const trustedUrl = new URL(trustedOrigin);
      return (
        (trustedUrl.protocol === "http:" || trustedUrl.protocol === "https:") &&
        trustedUrl.origin === origin
      );
    } catch {
      return false;
    }
  })
    ? origin
    : null;
};

// CORS middleware
app.use(
  "/*",
  cors({
    origin: (origin, c) => getAllowedCorsOrigin(origin, c.env) ?? "",
    credentials: false,
    allowHeaders: ["authorization", "content-type", "accept"],
    allowMethods: ["GET", "POST", "OPTIONS"],
  }),
);

// Health check endpoint
app.get("/", (c) => {
  return c.json({
    message: "Trip Budget API",
    version: "1.0.0",
    status: "running",
  });
});

// tRPC endpoint with authentication
app.use("*", async (c, next) => {
  const auth = createAuth(c.env);
  c.set("auth", auth);
  await next();
});

app.all("/api/auth/*", async (c) => {
  const auth = c.get("auth");
  return auth.handler(c.req.raw);
});

app.use(
  "/trpc/*",
  trpcServer({
    router: appRouter,
    createContext: async (opts, c): Promise<Context> => {
      const auth = c.get("auth");
      const requestHeaders = c.req.raw.headers;
      const sessionResult = await auth.api.getSession({
        headers: requestHeaders,
      });

      return {
        env: c.env,
        executionCtx: c.executionCtx,
        auth,
        session: sessionResult?.session ?? null,
        user: sessionResult?.user ?? null,
        userId: sessionResult?.user?.id,
        requestHeaders,
      };
    },
  }),
);

export default app;
