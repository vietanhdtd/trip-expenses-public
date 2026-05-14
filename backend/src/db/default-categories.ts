import { getCurrentTimestamp } from '../lib/utils';
import { categories } from './schema';

export const DEFAULT_CATEGORY_SEEDS = [
  { key: 'food', name: 'Food', color: '#F97316', icon: 'food' },
  { key: 'transport', name: 'Transport', color: '#3B82F6', icon: 'car' },
  { key: 'stay', name: 'Stay', color: '#8B5CF6', icon: 'bed' },
  { key: 'activities', name: 'Activities', color: '#10B981', icon: 'star' },
] as const;

export const getDefaultCategoryId = (userId: string, key: (typeof DEFAULT_CATEGORY_SEEDS)[number]['key']) =>
  `default_${key}_${userId}`;

export const buildDefaultCategories = (userId: string, timestamp = getCurrentTimestamp()) =>
  DEFAULT_CATEGORY_SEEDS.map((category) => ({
    id: getDefaultCategoryId(userId, category.key),
    name: category.name,
    color: category.color,
    icon: category.icon,
    isDefault: false,
    userId,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

export const ensureDefaultCategoriesForUser = async (db: any, userId: string) => {
  await db
    .insert(categories)
    .values(buildDefaultCategories(userId))
    .onConflictDoNothing();
};
