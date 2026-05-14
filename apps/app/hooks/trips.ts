import { queryClient } from "@/services/react-query"
import {
  backendTrpcClient,
  type BackendRouterInputs,
  type BackendRouterOutputs,
} from "@/services/backend/trpcClient"
import { localizeServerError } from "@/services/backend/messages"
import { load, save } from "@/utils/storage"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useAuthState } from "@/hooks/useAuthState"

export type Trip = BackendRouterOutputs["trips"]["list"][number]
export type TripCreateInput = BackendRouterInputs["trips"]["create"]
export type TripUpdateInput = BackendRouterInputs["trips"]["update"]
type ApiResult<T> = { data: T; error: unknown }
type BackendTrip = BackendRouterOutputs["trips"]["list"][number]
const normalizeTrip = (trip: BackendTrip): Trip => trip

export const useTripsList = () => {
  const { user } = useAuthState()
  return useQuery({
    queryKey: ["trips"],
    queryFn: async () => {
      try {
        const trips = await backendTrpcClient.trips.list.query()
        return {
          data: trips
            .map(normalizeTrip)
            .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
          error: null,
        } as ApiResult<Trip[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    enabled: !!user?.id,
  })
}
export const useGetSelectedTrip = () =>
  useQuery({
    queryKey: ["selected-trip"],
    queryFn: () => (load("selected-trip") as Trip | null) ?? null,
  })
export const useAddTrip = () =>
  useMutation({
    mutationFn: async (newTrip: TripCreateInput) => {
      try {
        const response = await backendTrpcClient.trips.create.mutate(newTrip)
        return {
          data: [normalizeTrip(response)],
          error: null,
        } as ApiResult<Trip[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data) {
        queryClient.setQueryData(["trips"], (oldData: ApiResult<Trip[]>) =>
          oldData?.data?.length ? { ...oldData, data: [data.data[0], ...oldData.data] } : data,
        )
        save("selected-trip", data.data?.[0])
        queryClient.invalidateQueries({ queryKey: ["selected-trip"] })
      }
    },
  })
export const useUpdateTrip = () =>
  useMutation({
    mutationFn: async (newTrip: TripUpdateInput) => {
      if (!newTrip.id) return
      try {
        const response = await backendTrpcClient.trips.update.mutate(newTrip)
        return {
          data: [normalizeTrip(response)],
          error: null,
        } as ApiResult<Trip[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data?.[0]) {
        const newValue = data.data[0]
        queryClient.setQueryData(["trips"], (oldData: ApiResult<Trip[]>) => ({
          ...oldData,
          data: oldData?.data?.map((i) => (i.id === newValue.id ? newValue : i)),
        }))
        const trip = load("selected-trip") as Trip | null
        if (data.data[0].id === trip?.id) {
          await save("selected-trip", data.data[0])
          queryClient.invalidateQueries({ queryKey: ["selected-trip"] })
        }
      }
    },
  })
export const useRemoveTrip = () =>
  useMutation({
    mutationFn: async (tripId: Trip["id"]) => {
      try {
        await backendTrpcClient.trips.delete.mutate({ id: String(tripId) })
      } catch (error) {
        throw localizeServerError(error)
      }
      queryClient.setQueryData(["trips"], (oldData: ApiResult<Trip[]>) => ({
        ...oldData,
        data: oldData?.data?.filter((i) => i.id !== tripId),
      }))
    },
  })
