import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { createDbClient, type DbClient } from "../db/client";
import { appError, appSuccess, MESSAGE_CODES } from "../lib/server-messages";
import {
  budgets,
  budgetMembers,
  trips,
  members,
  categories,
  type Budget as BudgetRow,
} from "../db/schema";
import { eq, and, inArray } from "drizzle-orm";
import {
  generateId,
  getCurrentTimestamp,
  fromStoredMoneyAmount,
  fromStoredShareAmount,
  toStoredMoneyAmount,
  toStoredShareAmount,
} from "../lib/utils";

const hasPrecision = (value: number, scale: number) =>
  Math.abs(value * scale - Math.round(value * scale)) < 1e-8;

const ensureCategoryOwnership = async (
  db: DbClient,
  categoryId: string,
  userId: string
) => {
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
    .limit(1);

  if (!category) {
    throw appError({
      code: "NOT_FOUND",
      messageCode: MESSAGE_CODES.CATEGORY_NOT_FOUND,
      debugMessage: "Category not found",
    });
  }
};

const ensureMembersBelongToTrip = async (
  db: DbClient,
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
    throw appError({
      code: "BAD_REQUEST",
      messageCode: MESSAGE_CODES.MEMBER_NOT_IN_TRIP,
      debugMessage: "One or more members do not belong to this trip",
    });
  }
};

const serializeBudget = <T extends { amount: number }>(budget: T) => ({
  ...budget,
  amount: fromStoredMoneyAmount(budget.amount),
});

type BudgetMemberDto = {
  id: string;
  memberId?: string;
  memberName?: string | null;
  name?: string | null;
  share: number;
};

interface BudgetDto extends Omit<BudgetRow, 'amount'>, Record<string, unknown> {
  amount: number;
  date: string | null;
  note: string | null;
  categoryId: string | null;
  memberIds: string[];
  members: BudgetMemberDto[];
}

type BudgetWithMembers = BudgetRow & Partial<Pick<BudgetDto, 'memberIds' | 'members'>>;

const toBudgetDto = (budget: BudgetWithMembers): BudgetDto => ({
  ...serializeBudget(budget),
  date: budget.date ?? null,
  note: budget.note ?? null,
  categoryId: budget.categoryId ?? null,
  memberIds: budget.memberIds ?? [],
  members: budget.members ?? [],
});

const serializeBudgetMember = <T extends { share: number }>(member: T) => ({
  ...member,
  share: fromStoredShareAmount(member.share),
});

// Validation schemas
const createBudgetSchema = z.object({
  tripId: z.string(),
  name: z.string().min(1, "Name is required").max(200, "Name too long"),
  amount: z
    .number()
    .positive("Amount must be positive")
    .refine(
      (value) => hasPrecision(value, 100),
      "Amount must have at most 2 decimal places"
    ),
  date: z.string().optional(),
  note: z.string().optional(),
  categoryId: z.string().optional(),
  memberIds: z.array(z.string()).optional(), // Member IDs to share this budget
});

const updateBudgetSchema = z.object({
  id: z.string(),
  name: z
    .string()
    .min(1, "Name is required")
    .max(200, "Name too long")
    .optional(),
  amount: z
    .number()
    .positive("Amount must be positive")
    .refine(
      (value) => hasPrecision(value, 100),
      "Amount must have at most 2 decimal places"
    )
    .optional(),
  date: z.string().optional(),
  note: z.string().optional(),
  categoryId: z.string().optional(),
  memberIds: z.array(z.string()).optional(),
});

const getBudgetSchema = z.object({
  id: z.string(),
});

const deleteBudgetSchema = z.object({
  id: z.string(),
});

const listBudgetsSchema = z.object({
  tripId: z.string(),
});

const addBudgetMemberSchema = z.object({
  budgetId: z.string(),
  memberId: z.string(),
  share: z
    .number()
    .positive("Share must be positive")
    .refine(
      (value) => hasPrecision(value, 10000),
      "Share must have at most 4 decimal places"
    )
    .default(1.0),
});

const removeBudgetMemberSchema = z.object({
  budgetId: z.string(),
  memberId: z.string(),
});

export const budgetsRouter = router({
  // Get all budgets for a specific trip
  list: protectedProcedure
    .input(listBudgetsSchema)
    .query(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify trip belongs to user
      const [trip] = await db
        .select()
        .from(trips)
        .where(and(eq(trips.id, input.tripId), eq(trips.userId, ctx.userId!)))
        .limit(1);

      if (!trip) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.TRIP_NOT_FOUND,
          debugMessage: "Trip not found",
        });
      }

      const tripBudgets = await db
        .select()
        .from(budgets)
        .where(eq(budgets.tripId, input.tripId))
        .orderBy(budgets.createdAt);

      const budgetIds = tripBudgets.map((budget) => budget.id);
      const budgetMemberRows =
        budgetIds.length > 0
          ? await db
              .select({
                budgetId: budgetMembers.budgetId,
                memberId: budgetMembers.memberId,
                memberName: members.name,
                share: budgetMembers.share,
              })
              .from(budgetMembers)
              .innerJoin(members, eq(budgetMembers.memberId, members.id))
              .where(inArray(budgetMembers.budgetId, budgetIds))
          : [];

      return tripBudgets.map((budget) => {
        const membersForBudget = budgetMemberRows.filter(
          (row) => row.budgetId === budget.id
        );
        return toBudgetDto({
          ...budget,
          memberIds: membersForBudget.map((member) => member.memberId),
          members: membersForBudget.map((member) => ({
            id: member.memberId,
            name: member.memberName,
            share: fromStoredShareAmount(member.share),
          })),
        });
      });
    }),

  // Get a single budget with its members
  get: protectedProcedure
    .input(getBudgetSchema)
    .query(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      const [budget] = await db
        .select()
        .from(budgets)
        .where(and(eq(budgets.id, input.id), eq(budgets.userId, ctx.userId!)))
        .limit(1);

      if (!budget) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.BUDGET_NOT_FOUND,
          debugMessage: "Budget not found",
        });
      }

      const budgetMembersList = await db
        .select({
          id: budgetMembers.id,
          memberId: budgetMembers.memberId,
          memberName: members.name,
          share: budgetMembers.share,
        })
        .from(budgetMembers)
        .innerJoin(members, eq(budgetMembers.memberId, members.id))
        .where(eq(budgetMembers.budgetId, input.id));

      return toBudgetDto({
        ...budget,
        memberIds: budgetMembersList.map((member) => member.memberId),
        members: budgetMembersList.map(serializeBudgetMember),
      });
    }),

  // Create a new budget
  create: protectedProcedure
    .input(createBudgetSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify trip belongs to user
      const [trip] = await db
        .select()
        .from(trips)
        .where(and(eq(trips.id, input.tripId), eq(trips.userId, ctx.userId!)))
        .limit(1);

      if (!trip) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Trip not found",
        });
      }

      if (input.categoryId) {
        await ensureCategoryOwnership(db, input.categoryId, ctx.userId!);
      }

      if (input.memberIds) {
        await ensureMembersBelongToTrip(
          db,
          input.memberIds,
          ctx.userId!,
          input.tripId
        );
      }

      const id = generateId("budget");
      const now = getCurrentTimestamp();

      const queries: any[] = [
        db.insert(budgets).values({
          id,
          name: input.name,
          amount: toStoredMoneyAmount(input.amount),
          date: input.date ?? null,
          note: input.note ?? null,
          categoryId: input.categoryId || null,
          tripId: input.tripId,
          userId: ctx.userId!,
          createdAt: now,
          updatedAt: now,
        }),
      ];

      if (input.memberIds && input.memberIds.length > 0) {
        const budgetMemberValues = [...new Set(input.memberIds)].map((memberId) => ({
          id: generateId("budgetmember"),
          budgetId: id,
          memberId,
          share: toStoredShareAmount(1.0),
          createdAt: now,
        }));
        queries.push(db.insert(budgetMembers).values(budgetMemberValues));
      }

      await db.batch(queries as any);

      const [created] = await db
        .select()
        .from(budgets)
        .where(eq(budgets.id, id))
        .limit(1);
      const createdMembers = await db
        .select({
          memberId: budgetMembers.memberId,
          memberName: members.name,
          share: budgetMembers.share,
        })
        .from(budgetMembers)
        .innerJoin(members, eq(budgetMembers.memberId, members.id))
        .where(eq(budgetMembers.budgetId, id));

      return appSuccess(MESSAGE_CODES.BUDGET_CREATED, toBudgetDto({
        ...created,
        memberIds: createdMembers.map((member) => member.memberId),
        members: createdMembers.map((member) => ({
          id: member.memberId,
          memberId: member.memberId,
          memberName: member.memberName,
          share: fromStoredShareAmount(member.share),
        })),
      }));
    }),

  // Update a budget
  update: protectedProcedure
    .input(updateBudgetSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Check if budget exists and belongs to user
      const [existing] = await db
        .select()
        .from(budgets)
        .where(and(eq(budgets.id, input.id), eq(budgets.userId, ctx.userId!)))
        .limit(1);

      if (!existing) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.BUDGET_NOT_FOUND,
          debugMessage: "Budget not found",
        });
      }

      // Build update object
      const updateData: Record<string, string | number | null> = {
        updatedAt: getCurrentTimestamp(),
      };

      if (input.name !== undefined) updateData.name = input.name;
      if (input.amount !== undefined)
        updateData.amount = toStoredMoneyAmount(input.amount);
      if (input.date !== undefined) updateData.date = input.date;
      if (input.note !== undefined) updateData.note = input.note;
      if (input.categoryId !== undefined) {
        if (input.categoryId) {
          await ensureCategoryOwnership(db, input.categoryId, ctx.userId!);
        }
        updateData.categoryId = input.categoryId ?? null;
      }

      let memberIdsToSet: string[] | undefined;
      if (input.memberIds !== undefined) {
        await ensureMembersBelongToTrip(
          db,
          input.memberIds,
          ctx.userId!,
          existing.tripId
        );
        memberIdsToSet = [...new Set(input.memberIds)];
      }

      const queries: any[] = [
        db.update(budgets).set(updateData).where(eq(budgets.id, input.id)),
      ];

      if (memberIdsToSet !== undefined) {
        queries.push(db.delete(budgetMembers).where(eq(budgetMembers.budgetId, input.id)));
        if (memberIdsToSet.length > 0) {
          queries.push(db.insert(budgetMembers).values(memberIdsToSet.map((memberId) => ({
            id: generateId("budgetmember"),
            budgetId: input.id,
            memberId,
            share: toStoredShareAmount(1.0),
            createdAt: getCurrentTimestamp(),
          }))));
        }
      }

      await db.batch(queries as any);

      const [updated] = await db
        .select()
        .from(budgets)
        .where(eq(budgets.id, input.id))
        .limit(1);

      const updatedMembers = await db
        .select({
          memberId: budgetMembers.memberId,
          memberName: members.name,
          share: budgetMembers.share,
        })
        .from(budgetMembers)
        .innerJoin(members, eq(budgetMembers.memberId, members.id))
        .where(eq(budgetMembers.budgetId, input.id));

      return appSuccess(MESSAGE_CODES.BUDGET_UPDATED, toBudgetDto({
        ...updated,
        memberIds: updatedMembers.map((member) => member.memberId),
        members: updatedMembers.map((member) => ({
          id: member.memberId,
          memberId: member.memberId,
          memberName: member.memberName,
          share: fromStoredShareAmount(member.share),
        })),
      }));
    }),

  // Delete a budget
  delete: protectedProcedure
    .input(deleteBudgetSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Check if budget exists and belongs to user
      const [existing] = await db
        .select()
        .from(budgets)
        .where(and(eq(budgets.id, input.id), eq(budgets.userId, ctx.userId!)))
        .limit(1);

      if (!existing) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.BUDGET_NOT_FOUND,
          debugMessage: "Budget not found",
        });
      }

      // Delete budget (cascades to budget_members)
      await db.delete(budgets).where(eq(budgets.id, input.id));

      return appSuccess(MESSAGE_CODES.BUDGET_DELETED, { success: true });
    }),

  // Add a member to a budget
  addMember: protectedProcedure
    .input(addBudgetMemberSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify budget belongs to user
      const [budget] = await db
        .select()
        .from(budgets)
        .where(
          and(eq(budgets.id, input.budgetId), eq(budgets.userId, ctx.userId!))
        )
        .limit(1);

      if (!budget) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.BUDGET_NOT_FOUND,
          debugMessage: "Budget not found",
        });
      }

      await ensureMembersBelongToTrip(
        db,
        [input.memberId],
        ctx.userId!,
        budget.tripId
      );

      // Check if member is already in budget
      const [existing] = await db
        .select()
        .from(budgetMembers)
        .where(
          and(
            eq(budgetMembers.budgetId, input.budgetId),
            eq(budgetMembers.memberId, input.memberId)
          )
        )
        .limit(1);

      if (existing) {
        throw appError({
          code: "CONFLICT",
          messageCode: MESSAGE_CODES.MEMBER_ALREADY_IN_BUDGET,
          debugMessage: "Member already in this budget",
        });
      }

      const id = generateId("budgetmember");
      await db.insert(budgetMembers).values({
        id,
        budgetId: input.budgetId,
        memberId: input.memberId,
        share: toStoredShareAmount(input.share),
        createdAt: getCurrentTimestamp(),
      });

      return appSuccess(MESSAGE_CODES.BUDGET_MEMBER_ADDED, { success: true, id });
    }),

  // Remove a member from a budget
  removeMember: protectedProcedure
    .input(removeBudgetMemberSchema)
    .mutation(async ({ input, ctx }) => {
      const db = createDbClient(ctx.env);

      // Verify budget belongs to user
      const [budget] = await db
        .select()
        .from(budgets)
        .where(
          and(eq(budgets.id, input.budgetId), eq(budgets.userId, ctx.userId!))
        )
        .limit(1);

      if (!budget) {
        throw appError({
          code: "NOT_FOUND",
          messageCode: MESSAGE_CODES.BUDGET_NOT_FOUND,
          debugMessage: "Budget not found",
        });
      }

      // Delete budget member
      await db
        .delete(budgetMembers)
        .where(
          and(
            eq(budgetMembers.budgetId, input.budgetId),
            eq(budgetMembers.memberId, input.memberId)
          )
        );

      return appSuccess(MESSAGE_CODES.BUDGET_MEMBER_REMOVED, { success: true });
    }),
});
