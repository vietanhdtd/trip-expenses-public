import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TRPCError } from '@trpc/server';
import { appRouter } from '../src/routers';
import { createMockContext, createMockEnv } from './helpers';

const db = vi.hoisted(() => ({
  select: vi.fn(), insert: vi.fn(), update: vi.fn(), delete: vi.fn(), batch: vi.fn(),
}));
const utils = vi.hoisted(() => ({ generateId: vi.fn(), getCurrentTimestamp: vi.fn() }));

vi.mock('../src/db/client', () => ({ createDbClient: vi.fn(() => db) }));
vi.mock('../src/lib/utils', async () => {
  const actual = await vi.importActual<typeof import('../src/lib/utils')>('../src/lib/utils');
  return {
    ...actual,
    generateId: utils.generateId,
    getCurrentTimestamp: utils.getCurrentTimestamp,
  };
});

const caller = (overrides = {}) => appRouter.createCaller(createMockContext({ userId: 'user_1', ...overrides } as never));

const resetDb = () => {
  db.select.mockReset(); db.insert.mockReset(); db.update.mockReset(); db.delete.mockReset(); db.batch.mockReset();
};

const mockRegisteredEmailLookup = (existingUsers: Array<{ id: string }> = []) => {
  db.select.mockReturnValue({
    from: vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(existingUsers),
      }),
    }),
  });
};

beforeEach(() => {
  vi.clearAllMocks(); resetDb();
  utils.generateId.mockImplementation((prefix?: string) => `${prefix ?? 'id'}_123`);
  utils.getCurrentTimestamp.mockReturnValue('2026-04-21T00:00:00.000Z');
});

describe('health', () => it('returns status payload', async () => {
  await expect(caller().health()).resolves.toMatchObject({ status: 'ok', message: expect.any(String) });
}));

describe('auth', () => {
  it('registers user', async () => {
    mockRegisteredEmailLookup();
    const auth = { api: { signUpEmail: vi.fn().mockResolvedValue({ user: { id: 'u1' }, token: 'tok' }) } };
    const result = await appRouter.createCaller(createMockContext({ auth: auth as never })).auth.register({ email: 'a@b.com', password: 'password1', callbackURL: 'http://localhost:8081/verify-account?email=a%40b.com' });
    expect(result).toMatchObject({ user: { id: 'u1' }, session: { token: 'tok' }, messageCode: 'AUTH_REGISTERED' });
  });

  it('defaults registration name from email', async () => {
    mockRegisteredEmailLookup();
    const signUpEmail = vi.fn().mockResolvedValue({ user: { id: 'u1' }, token: 'tok' });
    await appRouter.createCaller(createMockContext({ auth: { api: { signUpEmail } } as never })).auth.register({ email: 'alex.smith@b.com', password: 'password1', callbackURL: 'http://localhost:8081/verify-account?email=alex.smith%40b.com' });
    expect(signUpEmail).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ name: 'Alex Smith', callbackURL: 'http://localhost:8081/verify-account?email=alex.smith%40b.com' }) }));
  });

  it('rejects already registered emails before calling Better Auth signup', async () => {
    mockRegisteredEmailLookup([{ id: 'u1' }]);
    const signUpEmail = vi.fn();

    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { signUpEmail } } as never }))
        .auth.register({ email: 'a@b.com', password: 'password1', callbackURL: 'http://localhost:8081/verify-account?email=a%40b.com' })
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'AUTH_EMAIL_ALREADY_REGISTERED' });
    expect(signUpEmail).not.toHaveBeenCalled();
  });

  it('logs in user', async () => {
    const auth = { api: { signInEmail: vi.fn().mockResolvedValue({ user: { id: 'u1' }, token: 'tok' }) } };
    const result = await appRouter.createCaller(createMockContext({ auth: auth as never })).auth.login({ email: 'a@b.com', password: 'password1' });
    expect(result).toMatchObject({ user: { id: 'u1' }, session: { token: 'tok' }, messageCode: 'AUTH_SIGNED_IN' });
  });

  it('requests a password reset', async () => {
    const requestPasswordReset = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { requestPasswordReset } } as never }))
        .auth.requestPasswordReset({ email: 'a@b.com' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_PASSWORD_RESET_REQUESTED' });
    expect(requestPasswordReset).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          email: 'a@b.com',
          redirectTo: 'http://localhost/forgot-password',
        }),
      })
    );
  });

  it('sends verification email', async () => {
    const sendVerificationEmail = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { sendVerificationEmail } } as never }))
        .auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'vietanh.tripbudget://verify-account?email=a%40b.com' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_VERIFICATION_EMAIL_SENT' });
    expect(sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          email: 'a@b.com',
          callbackURL: 'vietanh.tripbudget://verify-account?email=a%40b.com',
        }),
      })
    );
  });

  it('allows Expo callback URLs outside production', async () => {
    const sendVerificationEmail = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter.createCaller(createMockContext({
        env: createMockEnv({ ENVIRONMENT: 'test' }),
        auth: { api: { sendVerificationEmail } } as never,
      })).auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'exp://127.0.0.1:8081/--/verify-account?email=a%40b.com' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_VERIFICATION_EMAIL_SENT' });
    expect(sendVerificationEmail).toHaveBeenCalled();
  });

  it('allows configured production callback URLs', async () => {
    const sendVerificationEmail = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter.createCaller(createMockContext({
        env: createMockEnv({
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://app.tripbudget.example',
          BETTER_AUTH_TRUSTED_ORIGINS: 'https://app.tripbudget.example',
        }),
        auth: { api: { sendVerificationEmail } } as never,
      })).auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'https://app.tripbudget.example/verify-account?email=a%40b.com' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_VERIFICATION_EMAIL_SENT' });
    expect(sendVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ callbackURL: 'https://app.tripbudget.example/verify-account?email=a%40b.com' }) }));
  });

  it('rejects Expo callback URLs in production', async () => {
    const auth = { api: { sendVerificationEmail: vi.fn() } };
    await expect(
      appRouter.createCaller(createMockContext({
        env: createMockEnv({
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://app.tripbudget.example',
          BETTER_AUTH_TRUSTED_ORIGINS: 'https://app.tripbudget.example',
        }),
        auth: auth as never,
      })).auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'exp://127.0.0.1:8081/--/verify-account?email=a%40b.com' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects hostile production native callback URLs for the app scheme', async () => {
    const auth = { api: { sendVerificationEmail: vi.fn() } };
    const caller = appRouter.createCaller(createMockContext({
      env: createMockEnv({
        ENVIRONMENT: 'production',
        WEB_APP_URL: 'https://app.tripbudget.example',
        EXPO_SCHEME: 'vietanh.tripbudget',
      }),
      auth: auth as never,
    }));

    await expect(
      caller.auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'vietanh.tripbudget://evil.example/--/verify-account?email=a%40b.com' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });

    await expect(
      caller.auth.sendVerificationEmail({ email: 'a@b.com', callbackURL: 'vietanh.tripbudget://evil.example/verify-account?email=a%40b.com' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects untrusted registration callback URLs', async () => {
    const auth = { api: { signUpEmail: vi.fn() } };
    await expect(
      appRouter.createCaller(createMockContext({ auth: auth as never })).auth.register({
        email: 'a@b.com',
        password: 'password1',
        callbackURL: 'https://evil.example/verify-account',
      })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects untrusted reset redirect URLs', async () => {
    const requestPasswordReset = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { requestPasswordReset } } as never }))
        .auth.requestPasswordReset({ email: 'a@b.com', redirectTo: 'https://evil.example/forgot-password' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('rejects localhost fallback reset redirects in production', async () => {
    const requestPasswordReset = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter.createCaller(createMockContext({
        env: createMockEnv({
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://app.tripbudget.example',
          BETTER_AUTH_TRUSTED_ORIGINS: 'https://app.tripbudget.example',
          RESET_PASSWORD_REDIRECT_URL: 'http://localhost/forgot-password',
        }),
        auth: { api: { requestPasswordReset } } as never,
      })).auth.requestPasswordReset({ email: 'a@b.com' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('accepts configured production reset redirects', async () => {
    const requestPasswordReset = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter.createCaller(createMockContext({
        env: createMockEnv({
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://app.tripbudget.example',
          BETTER_AUTH_TRUSTED_ORIGINS: 'https://app.tripbudget.example',
          RESET_PASSWORD_REDIRECT_URL: 'https://app.tripbudget.example/forgot-password',
        }),
        auth: { api: { requestPasswordReset } } as never,
      })).auth.requestPasswordReset({ email: 'a@b.com' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_PASSWORD_RESET_REQUESTED' });
    expect(requestPasswordReset).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ redirectTo: 'https://app.tripbudget.example/forgot-password' }) }));
  });

  it('resets password with token', async () => {
    const resetPassword = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { resetPassword } } as never }))
        .auth.resetPassword({ token: 'reset-token', newPassword: 'password123' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_PASSWORD_RESET_COMPLETED' });
    expect(resetPassword).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          token: 'reset-token',
          newPassword: 'password123',
        },
      })
    );
  });

  it('changes password', async () => {
    const changePassword = vi.fn().mockResolvedValue({ success: true });
    await expect(
      appRouter
        .createCaller(createMockContext({ auth: { api: { changePassword } } as never }))
        .auth.changePassword({ currentPassword: 'oldpassword', newPassword: 'newpassword123' })
    ).resolves.toMatchObject({ success: true, messageCode: 'AUTH_PASSWORD_CHANGED' });
    expect(changePassword).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          currentPassword: 'oldpassword',
          newPassword: 'newpassword123',
          revokeOtherSessions: true,
        },
      })
    );
  });

  it('maps login validation errors', async () => {
    await expect(caller().auth.login({ email: 'bad', password: 'x' })).rejects.toBeInstanceOf(TRPCError);
  });

  it('blocks logout without session', async () => {
    await expect(appRouter.createCaller(createMockContext({ userId: undefined })).auth.logout()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('maps unverified-email login errors to a message code', async () => {
    const auth = {
      api: {
        signInEmail: vi.fn().mockRejectedValue(
          new Response(JSON.stringify({ code: 'EMAIL_NOT_VERIFIED', message: 'Email not verified' }), {
            status: 403,
            headers: { 'content-type': 'application/json' },
          })
        ),
      },
    };

    await expect(
      appRouter.createCaller(createMockContext({ auth: auth as never })).auth.login({ email: 'a@b.com', password: 'password1' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN', message: 'AUTH_EMAIL_NOT_VERIFIED' });
  });

  it('does not leak email verification status', async () => {
    db.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([{ emailVerified: true }]),
        }),
      }),
    });

    const result = await caller().auth.checkEmailVerification({ email: 'A@B.COM' });
    expect(result).toEqual(expect.any(Object));
    expect(result).not.toHaveProperty('emailVerified');
  });

  it('returns me payload', async () => {
    const me = { id: 'u1', email: 'a@b.com' };
    await expect(appRouter.createCaller(createMockContext({ user: me as never })).auth.me()).resolves.toEqual(me);
  });

  it('logs out with active session', async () => {
    const auth = { api: { signOut: vi.fn().mockResolvedValue(undefined) } };
    await expect(appRouter.createCaller(createMockContext({ auth: auth as never })).auth.logout()).resolves.toMatchObject({ success: true, messageCode: 'AUTH_SIGNED_OUT' });
  });
});

describe('categories', () => {
  it('lists categories', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 'default_food_user_1', isDefault: false }, { id: 'c1', isDefault: false }]) }) }) });
    await expect(caller().categories.list()).resolves.toEqual(expect.arrayContaining([expect.objectContaining({ id: 'default_food_user_1', isDefault: false }), expect.objectContaining({ id: 'c1', isDefault: false })]));
  });
  it('gets missing category', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().categories.get({ id: 'c1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('gets default category', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'default_food_user_1', isDefault: false }]) }) }) });
    await expect(caller().categories.get({ id: 'default_food_user_1' })).resolves.toMatchObject({ id: 'default_food_user_1', isDefault: false });
  });
  it('creates category', async () => {
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().categories.create({ name: 'Food', color: '#fff', icon: 'food' })).resolves.toMatchObject({ id: 'cat_123', name: 'Food', color: '#fff', icon: 'food', isDefault: false });
  });
  it('updates category', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'c1' }]) }) }) });
    db.update.mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) });
    await expect(caller().categories.update({ id: 'c1', name: 'Transport' })).resolves.toMatchObject({ id: 'c1', name: 'Transport' });
  });
  it('deletes category', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'c1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().categories.delete({ id: 'c1' })).resolves.toMatchObject({ success: true, messageCode: 'CATEGORY_DELETED' });
  });

});

describe('trips', () => {
  it('lists trips', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 't1' }]) }) }) });
    await expect(caller().trips.list()).resolves.toEqual([{ id: 't1', budget: null, currency: null, description: null, destination: null, endDate: null, member: null, startDate: null }]);
  });
  it('creates and fetches trip', async () => {
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 't1' }]), limit: vi.fn().mockResolvedValue([{ id: 't1' }]) }) }) });
    await expect(caller().trips.create({ name: 'Paris', currency: 'USD', hasIndividualMember: true, member: 'Alex', budget: 2500 })).resolves.toMatchObject({ id: 'trip_123', currency: 'USD', hasIndividualMember: true, member: 'Alex', budget: 2500 });
    await expect(caller().trips.get({ id: 't1' })).resolves.toMatchObject({ id: 't1' });
  });
  it('updates trip', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 't1' }]) }) }) });
    db.update.mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) });
    await expect(caller().trips.update({ id: 't1', name: 'Rome' })).resolves.toMatchObject({ id: 't1', name: 'Rome' });
  });
  it('rejects missing trip on delete', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().trips.delete({ id: 't1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('deletes trip with cleanup in a transaction', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 't1', userId: 'user_1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });

    await expect(caller().trips.delete({ id: 't1' })).resolves.toMatchObject({ success: true, messageCode: 'TRIP_DELETED' });
    expect(db.delete).toHaveBeenCalled();
  });
});

describe('members', () => {
  it('lists members for owned trip', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) }) });
    await expect(caller().members.list({ tripId: 'trip1' })).resolves.toEqual([{ id: 'm1', color: null, email: null, phone: null }]);
  });
  it('gets member', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) }) });
    await expect(caller().members.get({ id: 'm1' })).resolves.toEqual({ id: 'm1', color: null, email: null, phone: null });
  });
  it('creates member', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1' }]) }) }) });
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().members.create({ tripId: 'trip1', name: 'Alex', color: '#123456' })).resolves.toMatchObject({ id: 'member_123', name: 'Alex', color: '#123456' });
  });
  it('updates member', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) }) });
    db.update.mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) });
    await expect(caller().members.update({ id: 'm1', name: 'Alex' })).resolves.toMatchObject({ id: 'm1', name: 'Alex', color: null });
  });
  it('rejects delete when member used as payer', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1' }]) }) }) });
    await expect(caller().members.delete({ id: 'm1' })).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});

describe('budgets', () => {
  it('lists budgets', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 'b1', amount: 10000, date: null, note: null, categoryId: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().budgets.list({ tripId: 'trip1' })).resolves.toEqual([{ id: 'b1', amount: 100, date: null, note: null, categoryId: null, memberIds: [], members: [] }]);
  });
  it('creates budget with member links', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'cat1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) });
    db.batch.mockResolvedValue(undefined);
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'budget_123', amount: 10000, date: null, note: null, categoryId: 'cat1', tripId: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ memberId: 'm1', memberName: 'Alex', share: 10000 }]) }) }) });
    await expect(caller().budgets.create({ tripId: 'trip1', name: 'Stay', amount: 100, categoryId: 'cat1', memberIds: ['m1'] })).resolves.toMatchObject({ id: 'budget_123', memberIds: ['m1'], members: [{ memberId: 'm1', memberName: 'Alex' }] });
  });
  it('rejects missing budget', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().budgets.get({ id: 'b1' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('updates budget', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1', tripId: 'trip1' }]) }) }) });
    db.update.mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1', amount: 2550, date: null, note: null, categoryId: null, tripId: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1', amount: 2550, date: null, note: null, categoryId: null, tripId: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().budgets.update({ id: 'b1', amount: 25.5 })).resolves.toMatchObject({ id: 'b1', amount: 25.5 });
  });
  it('deletes budget', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().budgets.delete({ id: 'b1' })).resolves.toMatchObject({ success: true, messageCode: 'BUDGET_DELETED' });
  });
  it('adds member', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1', tripId: 'trip1' }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().budgets.addMember({ budgetId: 'b1', memberId: 'm1', share: 1 })).resolves.toMatchObject({ success: true });
  });
  it('removes member', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'b1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().budgets.removeMember({ budgetId: 'b1', memberId: 'm1' })).resolves.toMatchObject({ success: true, messageCode: 'BUDGET_MEMBER_REMOVED' });
  });
});

describe('expenses', () => {
  it('lists expenses', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1', hasIndividualMember: true }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ orderBy: vi.fn().mockResolvedValue([{ id: 'e1', amount: 1234, description: null, date: '2026-04-21', paymentMethod: null, categoryId: null, budgetId: null, paidById: 'm1', receiptUrl: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) });
    await expect(caller().expenses.list({ tripId: 'trip1' })).resolves.toEqual([{ id: 'e1', amount: 12.34, description: null, note: null, paymentMethod: null, categoryId: null, budgetId: null, receiptUrl: null, category: null, paidBy: null, participantIds: [], participants: [], date: '2026-04-21', paidById: 'm1' }]);
  });
  it('gets expense', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1', amount: 1234, description: null, date: '2026-04-21', paymentMethod: null, categoryId: null, budgetId: null, paidById: 'm1', receiptUrl: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1', hasIndividualMember: true }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1', name: 'Alex', color: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 'ep1', share: 10000, memberId: 'm1', memberName: 'Alex' }]) }) }) });
    await expect(caller().expenses.get({ id: 'e1' })).resolves.toEqual({ id: 'e1', amount: 12.34, description: null, note: null, paymentMethod: null, categoryId: null, budgetId: null, receiptUrl: null, category: null, paidBy: { id: 'm1', name: 'Alex', color: null }, participantIds: ['m1'], participants: [{ id: 'ep1', share: 1, memberId: 'm1', memberName: 'Alex' }], date: '2026-04-21', paidById: 'm1' });
  });
  it('creates expense and participants', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1', hasIndividualMember: true }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'expense_123', amount: 1234, description: null, date: '2026-04-21', paymentMethod: null, categoryId: null, budgetId: null, paidById: 'm1', receiptUrl: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1', name: 'Alex', color: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }) });
    db.batch.mockResolvedValue(undefined);
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().expenses.create({ tripId: 'trip1', name: 'Taxi', amount: 12.34, date: '2026-04-21', paidById: 'm1' })).resolves.toMatchObject({ id: 'expense_123' });
  });
  it('creates count-only expense without payer or participants', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1', hasIndividualMember: false }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'expense_123', amount: 1234, description: null, date: '2026-04-21', paymentMethod: null, categoryId: null, budgetId: null, paidById: null, receiptUrl: null }]) }) }) });
    db.batch.mockResolvedValue(undefined);
    db.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().expenses.create({ tripId: 'trip1', name: 'Taxi', amount: 12.34, date: '2026-04-21' })).resolves.toMatchObject({ id: 'expense_123', paidBy: null, participantIds: [], participants: [] });
  });
  it('updates expense', async () => {
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1', tripId: 'trip1' }]) }) }) });
    db.update.mockReturnValue({ set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'trip1', hasIndividualMember: true }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([{ id: 'm1' }]) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1', amount: 2050, description: null, date: '2026-04-21', paymentMethod: null, categoryId: null, budgetId: null, paidById: 'm1', receiptUrl: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'm1', name: 'Alex', color: null }]) }) }) });
    db.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ innerJoin: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().expenses.update({ id: 'e1', amount: 20.5, paidById: 'm1' })).resolves.toMatchObject({ id: 'e1', amount: 20.5 });
  });
  it('deletes expense', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().expenses.delete({ id: 'e1' })).resolves.toMatchObject({ success: true, messageCode: 'EXPENSE_DELETED' });
  });
  it('rejects addParticipant for missing expense', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }) }) });
    await expect(caller().expenses.addParticipant({ expenseId: 'e1', memberId: 'm1', share: 1 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('removes participant', async () => {
    db.select.mockReturnValue({ from: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([{ id: 'e1' }]) }) }) });
    db.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    await expect(caller().expenses.removeParticipant({ expenseId: 'e1', memberId: 'm1' })).resolves.toMatchObject({ success: true, messageCode: 'EXPENSE_PARTICIPANT_REMOVED' });
  });
});
