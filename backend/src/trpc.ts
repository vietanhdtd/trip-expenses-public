import { initTRPC } from "@trpc/server";
import { MESSAGE_CODES, type MessageCode, appError } from "./lib/server-messages";
import type { Context } from "./types";

// Initialize tRPC
const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error, ctx }) {
    const debugCause = error.cause as { debugMessage?: string } | undefined
    const isDev = (ctx?.env?.ENVIRONMENT ?? "production") !== "production"

    return {
      ...shape,
      data: {
        ...shape.data,
        messageCode: shape.message as MessageCode,
        ...(isDev && debugCause?.debugMessage ? { debugMessage: debugCause.debugMessage } : {}),
      },
    }
  },
});

// Export reusable router and procedure helpers
export const router = t.router;
export const publicProcedure = t.procedure;

// Protected procedure (requires authentication)
export const protectedProcedure = t.procedure.use(async (opts) => {
  const { ctx } = opts;

  if (!ctx.userId) {
    throw appError({
      code: "UNAUTHORIZED",
      messageCode: MESSAGE_CODES.COMMON_UNAUTHORIZED,
      debugMessage: "You must be logged in to access this resource",
    })
  }

  return opts.next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
    },
  });
});
