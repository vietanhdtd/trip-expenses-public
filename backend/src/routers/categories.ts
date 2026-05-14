import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { categories, type Category } from '../db/schema';
import { createDbClient } from '../db/client';
import { appError, appSuccess, MESSAGE_CODES } from '../lib/server-messages';
import { protectedProcedure, router } from '../trpc';
import { generateId, getCurrentTimestamp } from '../lib/utils';

interface CategoryDto extends Category, Record<string, unknown> {
  color: string | null;
  icon: string | null;
  isDefault: boolean;
  is_default: boolean;
}

const toCategoryDto = (category: Category): CategoryDto => ({
  ...category,
  color: category.color ?? null,
  icon: category.icon ?? null,
  isDefault: !!category.isDefault,
  is_default: !!category.isDefault,
});

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().optional(),
  icon: z.string().optional(),
});

const updateCategorySchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(100).optional(),
  color: z.string().optional(),
  icon: z.string().optional(),
});

export const categoriesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = createDbClient(ctx.env);
    const userCategories = await db.select().from(categories).where(eq(categories.userId, ctx.userId!)).orderBy(asc(categories.name));

    return userCategories.map(toCategoryDto);
  }),

  get: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [category] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, input.id), eq(categories.userId, ctx.userId!)))
      .limit(1);

    if (!category) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.CATEGORY_NOT_FOUND, debugMessage: 'Category not found' });
    return toCategoryDto(category);
  }),

  create: protectedProcedure.input(createCategorySchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const id = generateId('cat');
    const now = getCurrentTimestamp();

    const category = {
      id,
      name: input.name,
      color: input.color ?? null,
      icon: input.icon ?? null,
      isDefault: false,
      userId: ctx.userId!,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(categories).values(category);
    return appSuccess(MESSAGE_CODES.CATEGORY_CREATED, toCategoryDto(category));
  }),

  update: protectedProcedure.input(updateCategorySchema).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, input.id), eq(categories.userId, ctx.userId!)))
      .limit(1);

    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.CATEGORY_NOT_FOUND, debugMessage: 'Category not found' });
    const updated = {
      ...existing,
      name: input.name ?? existing.name,
      color: input.color ?? existing.color,
      icon: input.icon ?? existing.icon,
    };

    await db.update(categories).set({
      name: updated.name,
      color: updated.color,
      icon: updated.icon,
      updatedAt: getCurrentTimestamp(),
    }).where(eq(categories.id, input.id));
    return appSuccess(MESSAGE_CODES.CATEGORY_UPDATED, toCategoryDto(updated));
  }),

  delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input, ctx }) => {
    const db = createDbClient(ctx.env);
    const [existing] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, input.id), eq(categories.userId, ctx.userId!)))
      .limit(1);

    if (!existing) throw appError({ code: 'NOT_FOUND', messageCode: MESSAGE_CODES.CATEGORY_NOT_FOUND, debugMessage: 'Category not found' });
    await db.delete(categories).where(eq(categories.id, input.id));
    return appSuccess(MESSAGE_CODES.CATEGORY_DELETED, { success: true });
  }),
});
