import {
  backendTrpcClient,
  type BackendRouterInputs,
  type BackendRouterOutputs,
} from "@/services/backend/trpcClient"
import { localizeServerError } from "@/services/backend/messages"
import { queryClient } from "@/services/react-query"
import { useMutation, useQuery } from "@tanstack/react-query"

type BackendExpense = BackendRouterOutputs["expenses"]["list"][number]
export type ExpenseCategory = BackendExpense["category"]
export type Expense = BackendExpense & {
  categories: ExpenseCategory | null
}
type ApiResult<T> = { data: T; error: unknown }
export type ExpenseCreateInput = BackendRouterInputs["expenses"]["create"]
export type ExpenseUpdateInput = BackendRouterInputs["expenses"]["update"]
const normalizeExpense = (expense: BackendExpense): Expense => ({
  ...expense,
  categories: expense.category ?? null,
})

export const useExpenseList = (tripId?: string | number) =>
  useQuery({
    queryKey: ["expenses", tripId],
    queryFn: async () => {
      try {
        const expenses = await backendTrpcClient.expenses.list.query({ tripId: String(tripId) })
        return { data: expenses.map(normalizeExpense), error: null } as ApiResult<Expense[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    enabled: !!tripId,
  })
export const useAddExpense = () =>
  useMutation({
    mutationFn: async (expense: ExpenseCreateInput) => {
      try {
        const response = await backendTrpcClient.expenses.create.mutate(expense)
        const normalized = [normalizeExpense(response)]
        return { data: normalized, error: null } as ApiResult<Expense[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      const newValue = data?.data?.[0]
      if (!newValue) return
      queryClient.setQueryData(["expenses", newValue.tripId], (oldData: ApiResult<Expense[]> | undefined) =>
        oldData?.data?.length ? { ...oldData, data: [newValue, ...oldData.data] } : data,
      )
    },
  })
export const useUpdateExpense = () =>
  useMutation({
    mutationFn: async (expense: ExpenseUpdateInput) => {
      try {
        const response = await backendTrpcClient.expenses.update.mutate(expense)
        const normalized = [normalizeExpense(response)]
        return { data: normalized, error: null } as ApiResult<Expense[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      const newValue = data?.data?.[0]
      if (!newValue) return
      queryClient.setQueryData(["expenses", newValue.tripId], (oldData: ApiResult<Expense[]> | undefined) => ({
        ...oldData,
        data: oldData?.data?.map((i: Expense) => (i.id === newValue.id ? newValue : i)),
      }))
    },
  })
export const useDeleteExpense = () =>
  useMutation({
    mutationFn: async ({ id, tripId }: { id: string; tripId: string | number }) => {
      try {
        await backendTrpcClient.expenses.delete.mutate({ id: String(id) })
      } catch (error) {
        throw localizeServerError(error)
      }
      queryClient.setQueryData(["expenses", tripId], (oldData: ApiResult<Expense[]> | undefined) => ({
        ...oldData,
        data: oldData?.data?.filter((i: Expense) => i.id !== id),
      }))
    },
  })
