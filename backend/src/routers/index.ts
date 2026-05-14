import { router, publicProcedure } from '../trpc';
import { authRouter } from './auth';
import { categoriesRouter } from './categories';
import { tripsRouter } from './trips';
import { membersRouter } from './members';
import { budgetsRouter } from './budgets';
import { expensesRouter } from './expenses';

// Root router - combines all sub-routers
export const appRouter = router({
  // Health check
  health: publicProcedure.query(() => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      message: 'Trip Budget API is running',
    };
  }),

  // Sub-routers
  auth: authRouter,
  categories: categoriesRouter,
  trips: tripsRouter,
  members: membersRouter,
  budgets: budgetsRouter,
  expenses: expensesRouter,
});

// Export type definition of API for client
export type AppRouter = typeof appRouter;
