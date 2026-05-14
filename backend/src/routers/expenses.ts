import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { createDbClient } from '../db/client';
import {
  expenses,
  expenseMembers,
  trips,
  members,
  budgets,
  categories,
  type Expense as ExpenseRow,
  type Category as CategoryRow,
  type Member as MemberRow,
} from '../db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { appError, appSuccess, MESSAGE_CODES } from '../lib/server-messages';
import { generateId, getCurrentTimestamp, fromStoredMoneyAmount, fromStoredShareAmount, toStoredMoneyAmount, toStoredShareAmount } from '../lib/utils';

const hasPrecision = (value: number, scale: number) => Math.abs(value * scale - Math.round(value * scale)) < 1e-8;

type ExpenseCategoryDto = Pick<CategoryRow, 'id' | 'name'> & {
  color: string | null;
  icon: string | null;
};

type ExpenseMemberDto = {
  id: string;
  memberId: string;
  memberName: string | null;
  share: number;
};

type ExpensePayerDto = Pick<MemberRow, 'id' | 'name'> & {
  color: string | null;
};

interface ExpenseDto extends Omit<ExpenseRow, 'amount'>, Record<string, unknown> {
  amount: number;
  description: string | null;
  note: string | null;
  paymentMethod: string | null;
  categoryId: string | null;
  budgetId: string | null;
  paidById: string | null;
  receiptUrl: string | null;
  category: ExpenseCategoryDto | null;
  paidBy: ExpensePayerDto | null;
  participantIds: string[];
  participants: ExpenseMemberDto[];
}

type ExpenseRelations = Pick<ExpenseDto, 'category' | 'paidBy' | 'participantIds' | 'participants'>;

type ExpenseWithRelations = ExpenseRow & Partial<ExpenseRelations>;

const ensureCategoryOwnership = async (db: ReturnType<typeof createDbClient>, categoryId: string, userId: string) => {
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1);

  if (!category) {
    throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.CATEGORY_NOT_FOUND, debugMessage: 'Category not found' });
  }
};

const ensureBudgetBelongsToTrip = async (
  db: ReturnType<typeof createDbClient>,
  budgetId: string,
  userId: string,
  tripId: string
) => {
  const [budget] = await db
    .select({ id: budgets.id })
    .from(budgets)
    .where(
      and(
        eq(budgets.id, budgetId),
        eq(budgets.userId, userId),
        eq(budgets.tripId, tripId)
      )
    )
    .limit(1);

  if (!budget) {
    throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.BUDGET_NOT_IN_TRIP, debugMessage: 'Budget not found for this trip' });
  }
};

const ensureMembersBelongToTrip = async (
  db: ReturnType<typeof createDbClient>,
  memberIds: string[],
  userId: string,
  tripId: string
) => {
  const uniqueMemberIds = [...new Set(memberIds)];

  if (uniqueMemberIds.length === 0) {
    return;
  }

  const foundMembers = await db
    .select({ id: members.id })
    .from(members)
    .where(
      and(
        inArray(members.id, uniqueMemberIds),
        eq(members.userId, userId),
        eq(members.tripId, tripId)
      )
    );

  if (foundMembers.length !== uniqueMemberIds.length) {
    throw appError({ code: 'BAD_REQUEST', messageCode: MESSAGE_CODES.MEMBER_NOT_IN_TRIP, debugMessage: 'One or more members do not belong to this trip' });
  }
};

const serializeExpense = <T extends { amount: number }>(expense: T) => ({
  ...expense,
  amount: fromStoredMoneyAmount(expense.amount),
});

const toExpenseDto = (expense: ExpenseWithRelations): ExpenseDto => ({
  ...serializeExpense(expense),
  description: expense.description ?? null,
  note: expense.description ?? null,
  paymentMethod: expense.paymentMethod ?? null,
  categoryId: expense.categoryId ?? null,
  budgetId: expense.budgetId ?? null,
  paidById: expense.paidById ?? null,
  receiptUrl: expense.receiptUrl ?? null,
  category: expense.category ?? null,
  paidBy: expense.paidBy ?? null,
  participantIds: expense.participantIds ?? [],
  participants: expense.participants ?? [],
});

const buildExpenseRelations = async (
  db: ReturnType<typeof createDbClient>,
  expense: Pick<ExpenseRow, 'id' | 'categoryId' | 'paidById'>,
  hasIndividualMember: boolean,
): Promise<ExpenseRelations> => {
  const category = expense.categoryId ? await db.select().from(categories).where(eq(categories.id, expense.categoryId)).limit(1).then(([row]) => row ?? null) : null;
  const paidBy = hasIndividualMember && expense.paidById
    ? await db.select().from(members).where(eq(members.id, expense.paidById)).limit(1).then(([row]) => row ?? null)
    : null;

  const participantsList = hasIndividualMember
    ? await db
        .select({
          id: expenseMembers.id,
          memberId: expenseMembers.memberId,
          memberName: members.name,
          share: expenseMembers.share,
        })
        .from(expenseMembers)
        .innerJoin(members, eq(expenseMembers.memberId, members.id))
        .where(eq(expenseMembers.expenseId, expense.id))
    : [];

  return {
    category: category ? { id: category.id, name: category.name, color: category.color ?? null, icon: category.icon ?? null } : null,
    paidBy: paidBy ? { id: paidBy.id, name: paidBy.name, color: paidBy.color ?? null } : null,
    participantIds: participantsList.map((participant) => participant.memberId),
    participants: participantsList.map(serializeExpenseMember),
  };
};

const serializeExpenseMember = <T extends { share: number }>(participant: T) => ({
  ...participant,
  share: fromStoredShareAmount(participant.share),
});

// Validation schemas
const createExpenseSchema = z.object({
  tripId: z.string(),
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  amount: z.number().positive('Amount must be positive').refine((value) => hasPrecision(value, 100), 'Amount must have at most 2 decimal places'),
  description: z.string().optional(),
  date: z.string(), // ISO 8601 date string
  paymentMethod: z.string().optional(),
  categoryId: z.string().optional(),
  budgetId: z.string().optional(),
  paidById: z.string().optional(), // Member ID who paid
  participantIds: z.array(z.string()).optional(), // Member IDs who share this expense
  receiptUrl: z.string().optional(),
});

const updateExpenseSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required').max(200, 'Name too long').optional(),
  amount: z.number().positive('Amount must be positive').refine((value) => hasPrecision(value, 100), 'Amount must have at most 2 decimal places').optional(),
  description: z.string().optional(),
  date: z.string().optional(),
  paymentMethod: z.string().optional(),
  categoryId: z.string().optional(),
  budgetId: z.string().optional(),
  paidById: z.string().optional(),
  participantIds: z.array(z.string()).optional(),
  receiptUrl: z.string().optional(),
});

const getExpenseSchema = z.object({
  id: z.string(),
});

const deleteExpenseSchema = z.object({
  id: z.string(),
});

const listExpensesSchema = z.object({
  tripId: z.string(),
  budgetId: z.string().optional(),
});

const addExpenseParticipantSchema = z.object({
  expenseId: z.string(),
  memberId: z.string(),
  share: z.number().positive('Share must be positive').refine((value) => hasPrecision(value, 10000), 'Share must have at most 4 decimal places').default(1.0),
});

const removeExpenseParticipantSchema = z.object({
  expenseId: z.string(),
  memberId: z.string(),
});

export const expensesRouter = router({
  // Get all expenses for a specific trip (optionally filtered by budget)
  list: protectedProcedure
    .input(listExpensesSchema)
    .query(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify trip belongs to user
      const [trip] = await db
        .select()
        .from(trips)
        .where(
          and(
            eq(trips.id, input.tripId),
            eq(trips.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!trip) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.TRIP_NOT_FOUND, debugMessage: 'Trip not found' });
      }

      if (input.budgetId) {
        await ensureBudgetBelongsToTrip(db, input.budgetId, ctx.userId!, input.tripId);
      }

      // Build query
      let query = db.select().from(expenses).where(eq(expenses.tripId, input.tripId));

      // Add budget filter if provided
      if (input.budgetId) {
        query = db.select().from(expenses).where(
          and(
            eq(expenses.tripId, input.tripId),
            eq(expenses.budgetId, input.budgetId)
          )
        );
      }

      const tripExpenses = await query.orderBy(expenses.date);
      const expenseIds = tripExpenses.map((expense) => expense.id);
      const participantRows = trip.hasIndividualMember && expenseIds.length > 0 ? await db
        .select({ expenseId: expenseMembers.expenseId, memberId: expenseMembers.memberId, memberName: members.name, share: expenseMembers.share })
        .from(expenseMembers)
        .innerJoin(members, eq(expenseMembers.memberId, members.id))
        .where(inArray(expenseMembers.expenseId, expenseIds)) : [];

      const categoryIds = [...new Set(tripExpenses.map((expense) => expense.categoryId).filter(Boolean))];
      const categoriesList = categoryIds.length > 0 ? await db.select().from(categories).where(inArray(categories.id, categoryIds as string[])) : [];
      const categoryMap = new Map(categoriesList.map((category) => [category.id, category]));

      const memberIds = trip.hasIndividualMember ? [...new Set(tripExpenses.flatMap((expense) => expense.paidById ? [expense.paidById] : []))] : [];
      const payerRows = memberIds.length > 0 ? await db.select().from(members).where(inArray(members.id, memberIds as string[])) : [];
      const payerMap = new Map(payerRows.map((member) => [member.id, member]));

      return tripExpenses.map((expense) => {
        const participantsForExpense = trip.hasIndividualMember ? participantRows.filter((row) => row.expenseId === expense.id) : [];
        return toExpenseDto({
          ...expense,
          category: expense.categoryId ? categoryMap.get(expense.categoryId) ? { id: categoryMap.get(expense.categoryId)!.id, name: categoryMap.get(expense.categoryId)!.name, color: categoryMap.get(expense.categoryId)!.color ?? null, icon: categoryMap.get(expense.categoryId)!.icon ?? null } : null : null,
          paidBy: trip.hasIndividualMember && expense.paidById && payerMap.get(expense.paidById) ? { id: payerMap.get(expense.paidById)!.id, name: payerMap.get(expense.paidById)!.name, color: payerMap.get(expense.paidById)!.color ?? null } : null,
          participantIds: participantsForExpense.map((participant) => participant.memberId),
          participants: participantsForExpense.map((participant) => ({ id: participant.memberId, memberId: participant.memberId, memberName: participant.memberName, share: fromStoredShareAmount(participant.share) })),
        });
      });
    }),

  // Get a single expense with its participants
  get: protectedProcedure
    .input(getExpenseSchema)
    .query(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      const [expense] = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.id, input.id),
            eq(expenses.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!expense) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.EXPENSE_NOT_FOUND, debugMessage: 'Expense not found' });
      }

      const [trip] = await db.select().from(trips).where(eq(trips.id, expense.tripId)).limit(1);

      return toExpenseDto({ ...expense, ...(await buildExpenseRelations(db, expense, !!trip?.hasIndividualMember)) });
    }),

  // Create a new expense
  create: protectedProcedure
    .input(createExpenseSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify trip belongs to user
      const [trip] = await db
        .select()
        .from(trips)
        .where(
          and(
            eq(trips.id, input.tripId),
            eq(trips.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!trip) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.TRIP_NOT_FOUND, debugMessage: 'Trip not found' });
      }

      if (input.categoryId) {
        await ensureCategoryOwnership(db, input.categoryId, ctx.userId!);
      }

      if (input.budgetId) {
        await ensureBudgetBelongsToTrip(db, input.budgetId, ctx.userId!, input.tripId);
      }

      const normalizedParticipants = trip.hasIndividualMember ? (input.participantIds ? [...new Set(input.participantIds)] : undefined) : [];
      if (trip.hasIndividualMember && normalizedParticipants) {
        await ensureMembersBelongToTrip(db, normalizedParticipants, ctx.userId!, input.tripId);
      }

      const derivedPaidById = trip.hasIndividualMember
        ? input.paidById ?? (normalizedParticipants && normalizedParticipants.length > 0 ? normalizedParticipants[0] : undefined)
        : null;
      if (trip.hasIndividualMember) {
        if (!derivedPaidById) {
          throw appError({ code: 'BAD_REQUEST', messageCode: MESSAGE_CODES.EXPENSE_PAID_BY_REQUIRED, debugMessage: 'paidById is required when no participant can be used as payer' });
        }
        await ensureMembersBelongToTrip(db, [derivedPaidById], ctx.userId!, input.tripId);
      }

      const id = generateId('expense');
      const now = getCurrentTimestamp();

      const queries: any[] = [
        db.insert(expenses).values({
          id,
          name: input.name,
          amount: toStoredMoneyAmount(input.amount),
          description: input.description || null,
          date: input.date,
          paymentMethod: input.paymentMethod || null,
          categoryId: input.categoryId || null,
          budgetId: input.budgetId || null,
          tripId: input.tripId,
          paidById: derivedPaidById,
          receiptUrl: input.receiptUrl || null,
          userId: ctx.userId!,
          createdAt: now,
          updatedAt: now,
        }),
      ];

      if (trip.hasIndividualMember && normalizedParticipants && normalizedParticipants.length > 0) {
        const participantValues = normalizedParticipants.map(memberId => ({
          id: generateId('expensemember'),
          expenseId: id,
          memberId,
          share: toStoredShareAmount(1.0),
          createdAt: now,
        }));

        queries.push(db.insert(expenseMembers).values(participantValues));
      }

      await db.batch(queries as any);

      const [created] = await db.select().from(expenses).where(eq(expenses.id, id)).limit(1);
      return appSuccess(MESSAGE_CODES.EXPENSE_CREATED, toExpenseDto({ ...created, ...(await buildExpenseRelations(db, created, trip.hasIndividualMember)) }));
    }),

  // Update an expense
  update: protectedProcedure
    .input(updateExpenseSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Check if expense exists and belongs to user
      const [existing] = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.id, input.id),
            eq(expenses.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!existing) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.EXPENSE_NOT_FOUND, debugMessage: 'Expense not found' });
      }

      // Build update object
      const updateData: Record<string, string | number | null> = {
        updatedAt: getCurrentTimestamp(),
      };

      if (input.name !== undefined) updateData.name = input.name;
      if (input.amount !== undefined) updateData.amount = toStoredMoneyAmount(input.amount);
      if (input.description !== undefined) updateData.description = input.description;
      if (input.date !== undefined) updateData.date = input.date;
      if (input.paymentMethod !== undefined) updateData.paymentMethod = input.paymentMethod;
      if (input.categoryId !== undefined) {
        if (input.categoryId) {
          await ensureCategoryOwnership(db, input.categoryId, ctx.userId!);
        }
        updateData.categoryId = input.categoryId ?? null;
      }
      if (input.budgetId !== undefined) {
        if (input.budgetId) {
          await ensureBudgetBelongsToTrip(db, input.budgetId, ctx.userId!, existing.tripId);
        }
        updateData.budgetId = input.budgetId ?? null;
      }
      const [trip] = await db.select().from(trips).where(eq(trips.id, existing.tripId)).limit(1);

      if (input.paidById !== undefined) {
        if (trip?.hasIndividualMember) {
          await ensureMembersBelongToTrip(db, [input.paidById], ctx.userId!, existing.tripId);
          updateData.paidById = input.paidById;
        } else {
          updateData.paidById = null;
        }
      }
      if (input.receiptUrl !== undefined) updateData.receiptUrl = input.receiptUrl;

      let participantIdsToSet: string[] | undefined;
      if (input.participantIds !== undefined && trip?.hasIndividualMember) {
        participantIdsToSet = [...new Set(input.participantIds)];
        await ensureMembersBelongToTrip(db, participantIdsToSet, ctx.userId!, existing.tripId);
      }

      const derivedPaidById = trip?.hasIndividualMember
        ? input.paidById ?? (participantIdsToSet && participantIdsToSet.length > 0 ? participantIdsToSet[0] : existing.paidById)
        : null;
      if (trip?.hasIndividualMember) {
        if (!derivedPaidById) {
          throw appError({ code: 'BAD_REQUEST', messageCode: MESSAGE_CODES.EXPENSE_PAID_BY_REQUIRED, debugMessage: 'paidById is required when no participant can be used as payer' });
        }
        updateData.paidById = derivedPaidById;
      }

      const queries: any[] = [db.update(expenses).set(updateData).where(eq(expenses.id, input.id))];

      if (trip?.hasIndividualMember && participantIdsToSet !== undefined) {
        queries.push(db.delete(expenseMembers).where(eq(expenseMembers.expenseId, input.id)));
        if (participantIdsToSet.length > 0) {
          queries.push(db.insert(expenseMembers).values(participantIdsToSet.map((memberId) => ({
            id: generateId('expensemember'),
            expenseId: input.id,
            memberId,
            share: toStoredShareAmount(1.0),
            createdAt: getCurrentTimestamp(),
          }))));
        }
      }

      await db.batch(queries as any);

      const [updated] = await db
        .select()
        .from(expenses)
        .where(eq(expenses.id, input.id))
        .limit(1);

      return appSuccess(MESSAGE_CODES.EXPENSE_UPDATED, toExpenseDto({ ...updated, ...(await buildExpenseRelations(db, updated, !!trip?.hasIndividualMember)) }));
    }),

  // Delete an expense
  delete: protectedProcedure
    .input(deleteExpenseSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Check if expense exists and belongs to user
      const [existing] = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.id, input.id),
            eq(expenses.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!existing) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.EXPENSE_NOT_FOUND, debugMessage: 'Expense not found' });
      }

      // Delete expense (cascades to expense_members)
      await db
        .delete(expenses)
        .where(eq(expenses.id, input.id));

      return appSuccess(MESSAGE_CODES.EXPENSE_DELETED, { success: true });
    }),

  // Add a participant to an expense
  addParticipant: protectedProcedure
    .input(addExpenseParticipantSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify expense belongs to user
      const [expense] = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.id, input.expenseId),
            eq(expenses.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!expense) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.EXPENSE_NOT_FOUND, debugMessage: 'Expense not found' });
      }

      await ensureMembersBelongToTrip(db, [input.memberId], ctx.userId!, expense.tripId);

      // Check if member is already a participant
      const [existing] = await db
        .select()
        .from(expenseMembers)
        .where(
          and(
            eq(expenseMembers.expenseId, input.expenseId),
            eq(expenseMembers.memberId, input.memberId)
          )
        )
        .limit(1);

      if (existing) {
        throw appError({ code: 'CONFLICT', messageCode: MESSAGE_CODES.MEMBER_ALREADY_IN_EXPENSE, debugMessage: 'Member is already a participant in this expense' });
      }

      const id = generateId('expensemember');
      await db.insert(expenseMembers).values({
        id,
        expenseId: input.expenseId,
        memberId: input.memberId,
        share: toStoredShareAmount(input.share),
        createdAt: getCurrentTimestamp(),
      });

      return appSuccess(MESSAGE_CODES.EXPENSE_PARTICIPANT_ADDED, { success: true, id });
    }),

  // Remove a participant from an expense
  removeParticipant: protectedProcedure
    .input(removeExpenseParticipantSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify expense belongs to user
      const [expense] = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.id, input.expenseId),
            eq(expenses.userId, ctx.userId!)
          )
        )
        .limit(1);

      if (!expense) {
        throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.EXPENSE_NOT_FOUND, debugMessage: 'Expense not found' });
      }

      // Delete expense participant
      await db
        .delete(expenseMembers)
        .where(
          and(
            eq(expenseMembers.expenseId, input.expenseId),
            eq(expenseMembers.memberId, input.memberId)
          )
        );

      return appSuccess(MESSAGE_CODES.EXPENSE_PARTICIPANT_REMOVED, { success: true });
    }),
});
