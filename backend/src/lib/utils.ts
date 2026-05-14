import { customAlphabet } from 'nanoid';

// Generate unique IDs using nanoid
const nanoid = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 16);

export function generateId(prefix?: string): string {
  const id = nanoid();
  return prefix ? `${prefix}_${id}` : id;
}

// Format dates to ISO 8601
export function formatDate(date: Date): string {
  return date.toISOString();
}

// Parse ISO 8601 date strings
export function parseDate(dateString: string): Date {
  return new Date(dateString);
}

// Get current timestamp
export function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

export const MONEY_SCALE = 100;
export const SHARE_SCALE = 10000;

export function toStoredMoneyAmount(amount: number): number {
  return Math.round(amount * MONEY_SCALE);
}

export function fromStoredMoneyAmount(amount: number): number {
  return amount / MONEY_SCALE;
}

export function toStoredShareAmount(share: number): number {
  return Math.round(share * SHARE_SCALE);
}

export function fromStoredShareAmount(share: number): number {
  return share / SHARE_SCALE;
}

// Generate Unix timestamp (for session expiry)
export function getUnixTimestamp(date: Date = new Date()): number {
  return Math.floor(date.getTime() / 1000);
}

// Add days to a date
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Check if a session is expired
export function isSessionExpired(expiresAt: number): boolean {
  return getUnixTimestamp() > expiresAt;
}
