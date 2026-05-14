import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { createDbClient } from '../db/client';
import { expenses, members, trips, type Member } from '../db/schema';
import { appError, appSuccess, MESSAGE_CODES } from '../lib/server-messages';
import { protectedProcedure, router } from '../trpc';
import { generateId, getCurrentTimestamp } from '../lib/utils';

interface MemberDto extends Member, Record<string, unknown> {
  email: string | null;
  phone: string | null;
  color: string | null;
}

const toMemberDto = (member: Member): MemberDto => ({
  ...member,
  email: member.email ?? null,
  phone: member.phone ?? null,
  color: member.color ?? null,
});

const createMemberSchema = z.object({
  tripId: z.string(),
  name: z.string().min(1).max(200),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  color: z.string().optional(),
});

const updateMemberSchema = createMemberSchema.partial().extend({ id: z.string() });

export const membersRouter = router({
  list: protectedProcedure.input(z.object({ tripId: z.string() })).query(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [trip] = await db.select().from(trips).where(and(eq(trips.id, input.tripId), eq(trips.userId, ctx.userId!))).limit(1);
    if (!trip) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.MEMBER_TRIP_NOT_FOUND, debugMessage: 'Trip not found' });

    const tripMembers = await db.select().from(members).where(eq(members.tripId, input.tripId)).orderBy(members.name);
    return tripMembers.map(toMemberDto);
  }),

  get: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [member] = await db.select().from(members).where(and(eq(members.id, input.id), eq(members.userId, ctx.userId!))).limit(1);
    if (!member) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.MEMBER_NOT_FOUND, debugMessage: 'Member not found' });
    return toMemberDto(member);
  }),

  create: protectedProcedure.input(createMemberSchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [trip] = await db.select().from(trips).where(and(eq(trips.id, input.tripId), eq(trips.userId, ctx.userId!))).limit(1);
    if (!trip) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.MEMBER_TRIP_NOT_FOUND, debugMessage: 'Trip not found' });

    const id = generateId('member');
    const now = getCurrentTimestamp();
    const member = {
      id,
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      color: input.color ?? null,
      tripId: input.tripId,
      userId: ctx.userId!,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(members).values(member);
    return appSuccess(MESSAGE_CODES.MEMBER_CREATED, toMemberDto(member));
  }),

  update: protectedProcedure.input(updateMemberSchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db.select().from(members).where(and(eq(members.id, input.id), eq(members.userId, ctx.userId!))).limit(1);
    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.MEMBER_NOT_FOUND, debugMessage: 'Member not found' });

    const updated = {
      ...existing,
      name: input.name ?? existing.name,
      email: input.email ?? existing.email,
      phone: input.phone ?? existing.phone,
      color: input.color ?? existing.color,
    };

    await db.update(members).set({
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      color: updated.color,
      updatedAt: getCurrentTimestamp(),
    }).where(eq(members.id, input.id));
    return appSuccess(MESSAGE_CODES.MEMBER_UPDATED, toMemberDto(updated));
  }),

  delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db.select().from(members).where(and(eq(members.id, input.id), eq(members.userId, ctx.userId!))).limit(1);
    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.MEMBER_NOT_FOUND, debugMessage: 'Member not found' });
    const [payerExpense] = await db.select({ id: expenses.id }).from(expenses).where(eq(expenses.paidById, input.id)).limit(1);
    if (payerExpense) throw appError({ code: 'CONFLICT', messageCode: MESSAGE_CODES.MEMBER_DELETE_HAS_PAYER_EXPENSES, debugMessage: 'Cannot delete a member who is recorded as the payer on existing expenses' });
    await db.delete(members).where(eq(members.id, input.id));
    return appSuccess(MESSAGE_CODES.MEMBER_DELETED, { success: true });
  }),
});
