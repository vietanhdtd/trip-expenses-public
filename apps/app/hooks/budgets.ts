import { queryClient } from "@/services/react-query"
import {
  backendTrpcClient,
  type BackendRouterInputs,
  type BackendRouterOutputs,
} from "@/services/backend/trpcClient"
import { localizeServerError } from "@/services/backend/messages"
import { useMutation, useQuery } from "@tanstack/react-query"

export type Budget = BackendRouterOutputs["budgets"]["list"][number]
export type BudgetCreateInput = BackendRouterInputs["budgets"]["create"]
export type BudgetUpdateInput = BackendRouterInputs["budgets"]["update"]
type ApiResult<T> = { data: T; error: unknown }

const normalizeBudget = (budget: Budget): Budget => budget

export const useGetBudgets = (id?: string | number) =>
  useQuery({
    queryKey: ["budgets", id],
    queryFn: async () => {
      try {
        const budgets = await backendTrpcClient.budgets.list.query({ tripId: String(id) })
        return { data: budgets.map(normalizeBudget), error: null } as ApiResult<Budget[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    enabled: !!id,
  })

export const useAddBudget = () =>
  useMutation({
    mutationFn: async (budget: BudgetCreateInput) => {
      try {
        const response = await backendTrpcClient.budgets.create.mutate(budget)
        return { data: [normalizeBudget(response)], error: null } as ApiResult<Budget[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data)
        queryClient.setQueryData(["budgets", data.data[0].tripId], (oldData: ApiResult<Budget[]>) =>
          oldData?.data?.length ? { ...oldData, data: [data.data[0], ...oldData.data] } : data,
        )
    },
  })

export const useUpdateBudget = () =>
  useMutation({
    mutationFn: async (budget: BudgetUpdateInput) => {
      if (!budget.id) return
      try {
        const response = await backendTrpcClient.budgets.update.mutate(budget)
        return { data: [normalizeBudget(response)], error: null } as ApiResult<Budget[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data?.[0]) {
        const newValue = data.data[0]
        queryClient.setQueryData(
          ["budgets", data.data[0].tripId],
          (oldData: ApiResult<Budget[]>) => ({
            ...oldData,
            data: oldData?.data?.map((i) => (i.id === newValue.id ? newValue : i)),
          }),
        )
      }
    },
  })

export const useRemoveBudget = () =>
  useMutation({
    mutationFn: async ({ id, tripId }: { id: string; tripId: string | number }) => {
      try {
        await backendTrpcClient.budgets.delete.mutate({ id: String(id) })
      } catch (error) {
        throw localizeServerError(error)
      }
      queryClient.setQueryData(["budgets", tripId], (oldData: ApiResult<Budget[]>) => ({
        ...oldData,
        data: oldData?.data?.filter((i) => i.id !== id),
      }))
    },
  })
