import { queryClient } from "@/services/react-query"
import {
  backendTrpcClient,
  type BackendRouterInputs,
  type BackendRouterOutputs,
} from "@/services/backend/trpcClient"
import { localizeServerError } from "@/services/backend/messages"
import { useMutation, useQuery } from "@tanstack/react-query"

export type Member = BackendRouterOutputs["members"]["list"][number]
export type MemberCreateInput = BackendRouterInputs["members"]["create"]
export type MemberUpdateInput = BackendRouterInputs["members"]["update"]
type ApiResult<T> = { data: T; error: unknown }
type BackendMember = BackendRouterOutputs["members"]["list"][number]
const normalizeMember = (member: BackendMember): Member => member

export const useMemberList = (id?: string | number | null, enable?: boolean) =>
  useQuery({
    queryKey: ["members", id],
    queryFn: async () => {
      try {
        const members = await backendTrpcClient.members.list.query({ tripId: String(id) })
        return {
          data: members
            .map(normalizeMember)
            .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
          error: null,
        } as ApiResult<Member[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    enabled: !!id && enable,
  })
export const useAddMember = () =>
  useMutation({
    mutationFn: async (member: MemberCreateInput) => {
      try {
        const response = await backendTrpcClient.members.create.mutate(member)
        return {
          data: [normalizeMember(response)],
          error: null,
        } as ApiResult<Member[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data)
        queryClient.setQueryData(["members", data.data[0].tripId], (oldData: ApiResult<Member[]>) =>
          oldData?.data?.length ? { ...oldData, data: [data.data[0], ...oldData.data] } : data,
        )
    },
  })
export const useUpdateMember = () =>
  useMutation({
    mutationFn: async (member: MemberUpdateInput) => {
      if (!member.id) return
      try {
        const response = await backendTrpcClient.members.update.mutate(member)
        return {
          data: [normalizeMember(response)],
          error: null,
        } as ApiResult<Member[]>
      } catch (error) {
        throw localizeServerError(error)
      }
    },
    onSuccess: async (data) => {
      if (data?.data?.[0]) {
        const newValue = data.data[0]
        queryClient.setQueryData(
          ["members", data.data[0].tripId],
          (oldData: ApiResult<Member[]>) => ({
            ...oldData,
            data: oldData?.data?.map((i) => (i.id === newValue.id ? newValue : i)),
          }),
        )
      }
    },
  })
export const useDeleteMember = () =>
  useMutation({
    mutationFn: async ({ id, tripId }: { id: Member["id"]; tripId: Member["tripId"] }) => {
      try {
        await backendTrpcClient.members.delete.mutate({ id: String(id) })
      } catch (error) {
        throw localizeServerError(error)
      }
      queryClient.setQueryData(["members", tripId], (oldData: ApiResult<Member[]>) => ({
        ...oldData,
        data: oldData?.data?.filter((i) => i.id !== id),
      }))
    },
  })
