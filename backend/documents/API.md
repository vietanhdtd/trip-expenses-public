# Trip Budget API Documentation

Complete API reference for the Trip Budget backend.

## Base URL

- Development: `http://localhost:8787`
- Production: `https://api.tripbudget.app` (TODO: Update with actual URL)

## Authentication

The API uses session-based authentication with Bearer tokens.

### Headers

```
Authorization: Bearer <session_id>
```

Include the session ID from login/register in the Authorization header for protected endpoints.

## tRPC Endpoints

All tRPC endpoints are available at `/trpc/*`

### Health Check

```typescript
// Query
trpc.health.query()

// Response
{
  status: 'ok',
  timestamp: '2025-10-29T00:00:00.000Z',
  message: 'Trip Budget API is running'
}
```

---

## Authentication Routes

### `auth.register`

Register a new user account.

**Type:** Mutation
**Auth:** Public

**Input:**
```typescript
{
  email: string;      // Valid email address
  name: string;       // Min 2 characters
  password: string;   // Min 8 characters
}
```

**Response:**
```typescript
{
  user: {
    id: string;
    email: string;
    name: string;
  };
  session: {
    id: string;
    expiresAt: number;  // Unix timestamp
  };
}
```

### `auth.login`

Login to an existing account.

**Type:** Mutation
**Auth:** Public

**Input:**
```typescript
{
  email: string;
  password: string;
}
```

**Response:**
```typescript
{
  user: {
    id: string;
    email: string;
    name: string;
  };
  session: {
    id: string;
    expiresAt: number;
  };
}
```

### `auth.logout`

Logout and invalidate session.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  sessionId: string;
}
```

**Response:**
```typescript
{
  success: true
}
```

### `auth.me`

Get current user information.

**Type:** Query
**Auth:** Protected

**Response:**
```typescript
{
  id: string;
  email: string;
  name: string;
  createdAt: string;
}
```

---

## Category Routes

### `categories.list`

Get all categories for the current user.

**Type:** Query
**Auth:** Protected

**Response:**
```typescript
Array<{
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}>
```

### `categories.get`

Get a single category.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
```

### `categories.create`

Create a new category.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  name: string;  // Max 100 characters
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
}
```

### `categories.update`

Update a category.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
  name: string;  // Max 100 characters
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
}
```

### `categories.delete`

Delete a category.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

**Response:**
```typescript
{
  success: true
}
```

---

## Trip Routes

### `trips.list`

Get all trips for the current user.

**Type:** Query
**Auth:** Protected

**Response:**
```typescript
Array<{
  id: string;
  name: string;
  destination: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}>
```

### `trips.get`

Get a single trip.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

### `trips.create`

Create a new trip.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  name: string;                 // Required, max 200 characters
  destination?: string;
  startDate?: string;           // ISO 8601 date string
  endDate?: string;             // ISO 8601 date string
  description?: string;
}
```

### `trips.update`

Update a trip.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
  name?: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
}
```

### `trips.delete`

Delete a trip (cascades to members, budgets, and expenses).

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

---

## Member Routes

### `members.list`

Get all members for a specific trip.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
}
```

**Response:**
```typescript
Array<{
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  tripId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}>
```

### `members.get`

Get a single member.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

### `members.create`

Create a new member.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
  name: string;     // Required, max 200 characters
  email?: string;   // Valid email
  phone?: string;
}
```

### `members.update`

Update a member.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
  name?: string;
  email?: string;
  phone?: string;
}
```

### `members.delete`

Delete a member.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

---

## Budget Routes

### `budgets.list`

Get all budgets for a specific trip.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
}
```

### `budgets.get`

Get a single budget with its members.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
  amount: number;
  categoryId: string | null;
  tripId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  members: Array<{
    id: string;
    memberId: string;
    memberName: string;
    share: number;
  }>;
}
```

### `budgets.create`

Create a new budget.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
  name: string;                // Required, max 200 characters
  amount: number;              // Must be positive
  categoryId?: string;
  memberIds?: string[];        // Members to share this budget
}
```

### `budgets.update`

Update a budget.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
  name?: string;
  amount?: number;
  categoryId?: string;
}
```

### `budgets.delete`

Delete a budget.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

### `budgets.addMember`

Add a member to a budget.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  budgetId: string;
  memberId: string;
  share?: number;   // Default: 1.0 (equal share)
}
```

### `budgets.removeMember`

Remove a member from a budget.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  budgetId: string;
  memberId: string;
}
```

---

## Expense Routes

### `expenses.list`

Get all expenses for a specific trip.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
  budgetId?: string;  // Optional filter by budget
}
```

### `expenses.get`

Get a single expense with its participants.

**Type:** Query
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

**Response:**
```typescript
{
  id: string;
  name: string;
  amount: number;
  description: string | null;
  date: string;
  categoryId: string | null;
  budgetId: string | null;
  tripId: string;
  paidById: string;
  receiptUrl: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  participants: Array<{
    id: string;
    memberId: string;
    memberName: string;
    share: number;
  }>;
}
```

### `expenses.create`

Create a new expense.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  tripId: string;
  name: string;                // Required, max 200 characters
  amount: number;              // Must be positive
  description?: string;
  date: string;                // ISO 8601 date string
  categoryId?: string;
  budgetId?: string;
  paidById: string;            // Member ID who paid
  participantIds?: string[];   // Members who share this expense
  receiptUrl?: string;
}
```

### `expenses.update`

Update an expense.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
  name?: string;
  amount?: number;
  description?: string;
  date?: string;
  categoryId?: string;
  budgetId?: string;
  paidById?: string;
  receiptUrl?: string;
}
```

### `expenses.delete`

Delete an expense.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  id: string;
}
```

### `expenses.addParticipant`

Add a participant to an expense.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  expenseId: string;
  memberId: string;
  share?: number;   // Default: 1.0 (equal share)
}
```

### `expenses.removeParticipant`

Remove a participant from an expense.

**Type:** Mutation
**Auth:** Protected

**Input:**
```typescript
{
  expenseId: string;
  memberId: string;
}
```

---

## Error Codes

tRPC uses standard error codes:

- `BAD_REQUEST` - Invalid input data
- `UNAUTHORIZED` - Missing or invalid authentication
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `CONFLICT` - Resource already exists
- `INTERNAL_SERVER_ERROR` - Server error

**Error Response Format:**
```typescript
{
  error: {
    code: string;
    message: string;
  }
}
```

---

## Example Usage (TypeScript Client)

```typescript
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';
import type { AppRouter } from './backend/src/routers';

const client = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: 'http://localhost:8787/trpc',
      headers() {
        const session = localStorage.getItem('sessionId');
        return session ? { Authorization: `Bearer ${session}` } : {};
      },
    }),
  ],
});

// Register
const { user, session } = await client.auth.register.mutate({
  email: 'user@example.com',
  name: 'John Doe',
  password: 'securepassword123',
});

// Save session
localStorage.setItem('sessionId', session.id);

// Create a trip
const trip = await client.trips.create.mutate({
  name: 'Summer Vacation 2025',
  destination: 'Paris, France',
  startDate: '2025-07-01',
  endDate: '2025-07-14',
});

// List trips
const trips = await client.trips.list.query();
```

---

## Database Schema

See [src/db/schema.ts](src/db/schema.ts) for complete database schema definitions.

### Tables

- **users** - User accounts
- **sessions** - Authentication sessions
- **categories** - Expense categories
- **trips** - Trip information
- **members** - Trip participants
- **budgets** - Budget allocations
- **expenses** - Expense records
- **budget_members** - Budget member associations (junction)
- **expense_members** - Expense participant associations (junction)

---

## Rate Limiting

Currently no rate limiting is implemented. This should be added in production.

## CORS

CORS is currently set to allow all origins (`*`). Update this in production to match your frontend URL.
