import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { createDbClient } from '../db/client';
import { trips, type Trip } from '../db/schema';
import { appError, appSuccess, MESSAGE_CODES } from '../lib/server-messages';
import { protectedProcedure, router } from '../trpc';
import { generateId, getCurrentTimestamp } from '../lib/utils';

const createTripSchema = z.object({
  name: z.string().min(1).max(200),
  destination: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
  currency: z.string().optional(),
  hasIndividualMember: z.boolean().optional(),
  member: z.string().optional(),
  budget: z.number().optional(),
});

const updateTripSchema = createTripSchema.partial().extend({ id: z.string() });

interface TripDto extends Trip, Record<string, unknown> {
  destination: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  currency: string | null;
  member: string | null;
  budget: number | null;
}

const toTripDto = (trip: Trip): TripDto => ({
  ...trip,
  destination: trip.destination ?? null,
  startDate: trip.startDate ?? null,
  endDate: trip.endDate ?? null,
  description: trip.description ?? null,
  currency: trip.currency ?? null,
  member: trip.member ?? null,
  budget: trip.budget ?? null,
});

export const tripsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = createDbClient(ctx.env);
    const userTrips = await db.select().from(trips).where(eq(trips.userId, ctx.userId!)).orderBy(trips.createdAt);
    return userTrips.map(toTripDto);
  }),

  get: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [trip] = await db.select().from(trips).where(and(eq(trips.id, input.id), eq(trips.userId, ctx.userId!))).limit(1);
    if (!trip) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.TRIP_NOT_FOUND, debugMessage: 'Trip not found' });
    return toTripDto(trip);
  }),

  create: protectedProcedure.input(createTripSchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const id = generateId('trip');
    const now = getCurrentTimestamp();

    const trip = {
      id,
      name: input.name,
      destination: input.destination ?? null,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      description: input.description ?? null,
      currency: input.currency ?? null,
      hasIndividualMember: input.hasIndividualMember ?? false,
      member: input.member ?? null,
      budget: input.budget ?? null,
      userId: ctx.userId!,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(trips).values(trip);
    return appSuccess(MESSAGE_CODES.TRIP_CREATED, toTripDto(trip));
  }),

  update: protectedProcedure.input(updateTripSchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db.select().from(trips).where(and(eq(trips.id, input.id), eq(trips.userId, ctx.userId!))).limit(1);
    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.TRIP_NOT_FOUND, debugMessage: 'Trip not found' });

    const updated = {
      ...existing,
      name: input.name ?? existing.name,
      destination: input.destination ?? existing.destination,
      startDate: input.startDate ?? existing.startDate,
      endDate: input.endDate ?? existing.endDate,
      description: input.description ?? existing.description,
      currency: input.currency ?? existing.currency,
      hasIndividualMember: input.hasIndividualMember ?? existing.hasIndividualMember,
      member: input.member ?? existing.member,
      budget: input.budget ?? existing.budget,
    };

    await db.update(trips).set({
      name: updated.name,
      destination: updated.destination,
      startDate: updated.startDate,
      endDate: updated.endDate,
      description: updated.description,
      currency: updated.currency,
      hasIndividualMember: updated.hasIndividualMember,
      member: updated.member,
      budget: updated.budget,
      updatedAt: getCurrentTimestamp(),
    }).where(eq(trips.id, input.id));
    return appSuccess(MESSAGE_CODES.TRIP_UPDATED, toTripDto(updated));
  }),

  delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db.select().from(trips).where(and(eq(trips.id, input.id), eq(trips.userId, ctx.userId!))).limit(1);
    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.TRIP_NOT_FOUND, debugMessage: 'Trip not found' });
    await db.delete(trips).where(eq(trips.id, input.id));
    return appSuccess(MESSAGE_CODES.TRIP_DELETED, { success: true });
  }),
});
