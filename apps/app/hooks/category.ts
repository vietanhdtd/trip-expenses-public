import { useAuthState } from "@/hooks/useAuthState"
import {
  backendTrpcClient,
  type BackendRouterInputs,
  type BackendRouterOutputs,
} from "@/services/backend/trpcClient"
import { localizeServerError } from "@/services/backend/messages"
import { queryClient } from "@/services/react-query"
import { useMutation, useQuery } from "@tanstack/react-query"

export type Category = BackendRouterOutputs["categories"]["list"][number]
export type CategoryCreateInput = BackendRouterInputs["categories"]["create"]
export type CategoryUpdateInput = BackendRouterInputs["categories"]["update"]
type ApiResult<T> = { data: T; error: unknown }
type BackendCategory = BackendRouterOutputs["categories"]["list"][number]

const normalizeCategory = (category: BackendCategory): Category => category

export const useGetCategories = () => {
  const { user } = useAuthState()
  return useQuery({
    queryKey: ["categories", user?.id],
    queryFn: async () => {
      try {
        const categories = await backendTrpcClient.categories.list.query()
        return {
          data: categories
            .map(normalizeCategory)
            .sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? "")),
          error: null,
        } as ApiResult<Category[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
  })
}

export const useAddCategory = () => {
  const { user } = useAuthState()
  return useMutation({
    mutationFn: async (expense: CategoryCreateInput) => {
      try {
        const response = await backendTrpcClient.categories.create.mutate(expense)
        return { data: [normalizeCategory(response)], error: null } as ApiResult<
          Category[]
        >
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data)
        queryClient.setQueryData(["categories", user?.id], (oldData: ApiResult<Category[]>) =>
          oldData?.data?.length ? { ...oldData, data: [data.data[0], ...oldData.data] } : data,
        )
    },
  })
}

export const useDeleteCategory = () => {
  const { user } = useAuthState()
  return useMutation({
    mutationFn: async (id: Category["id"]) => {
      try {
        await backendTrpcClient.categories.delete.mutate({ id: String(id) })
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (_data, id) => {
      queryClient.setQueryData(["categories", user?.id], (oldData: ApiResult<Category[]>) => ({
        ...oldData,
        data: oldData?.data?.filter((i) => i.id !== id),
      }))
    },
  })
}

export const useUpdateCategory = () => {
  const { user } = useAuthState()
  return useMutation({
    mutationFn: async (cat: CategoryUpdateInput) => {
      if (!cat.id) return
      try {
        const response = await backendTrpcClient.categories.update.mutate(cat)
        return { data: [normalizeCategory(response)], error: null } as ApiResult<
          Category[]
        >
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      const updatedCategory = data?.data?.[0]
      if (!updatedCategory) return
      queryClient.setQueryData(["categories", user?.id], (oldData: ApiResult<Category[]>) => {
        if (!oldData?.data) return oldData
        return {
          ...oldData,
          data: oldData.data.map((item) => (item.id === updatedCategory.id ? updatedCategory : item)),
        }
      })
    },
  })
}
