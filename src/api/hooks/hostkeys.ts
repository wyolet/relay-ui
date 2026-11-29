import {
	queryOptions,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { keepAcrossScopes, usableList } from "@/api/hooks/usableList";
import type { DetachedLinks } from "@/api/types/errors";
import type {
	HostKey,
	HostKeyCreate,
	HostKeyListResponse,
	HostKeyUpdate,
} from "@/api/types/hostkey";
import type { components, operations } from "@/api/types.gen";
import { unwrap } from "@/api/unwrap";
import type { UsableList } from "@/lib/workContext";

/** Server-side filter/sort/page params accepted by GET /host-keys. */
export type HostKeysListParams = NonNullable<
	operations["list_host-keys"]["parameters"]["query"]
>;

/** Circuit-breaker status for one host key (see /host-keys/by-id/{id}/health). */
export type HostKeyHealth = components["schemas"]["hostKeyHealth"];

export const hostKeysListQueryOptions = queryOptions({
	queryKey: ["host-keys"] as const,
	queryFn: async (): Promise<HostKeyListResponse> => {
		const data = unwrap(await apiClient.GET("/host-keys"));
		return data;
	},
	staleTime: 30_000,
	gcTime: 5 * 60_000,
});

export function hostKeyDetailQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["host-keys", ref] as const,
		queryFn: async (): Promise<HostKey> => {
			const data = unwrap(
				await apiClient.GET("/host-keys/{ref}", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

export function hostKeyHealthQueryOptions(id: string) {
	return queryOptions({
		queryKey: ["host-keys", id, "health"] as const,
		queryFn: async (): Promise<HostKeyHealth> => {
			const data = unwrap(
				await apiClient.GET("/host-keys/by-id/{id}/health", {
					params: { path: { id } },
				}),
			);
			return data;
		},
		// Breaker state is live operational data — keep it fresh on the dashboard.
		staleTime: 15_000,
		refetchInterval: 30_000,
		gcTime: 5 * 60_000,
	});
}

/**
 * Host-keys gate which hosts a policy can reach, so a mutation dirties the
 * reachability graph (host-bindings + picker catalog) and the server-side
 * policy/host joins built from it.
 */
function invalidateHostKeyDependents(
	queryClient: ReturnType<typeof useQueryClient>,
): void {
	for (const key of [
		["host-keys"],
		["host-bindings"],
		["catalog"],
		["policies"],
		["hosts"],
	]) {
		void queryClient.invalidateQueries({ queryKey: key });
	}
}

export function useHostKeys() {
	return useSuspenseQuery(hostKeysListQueryOptions);
}

export function hostKeysListQuery(params: HostKeysListParams) {
	return queryOptions({
		queryKey: ["host-keys", "list", params] as const,
		queryFn: async (): Promise<HostKeyListResponse> =>
			unwrap(await apiClient.GET("/host-keys", { params: { query: params } })),
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/** The host keys of one provider account, with full specs. */
export function accountHostKeysQuery(accountId: string) {
	return hostKeysListQuery({ account_id: [accountId] });
}

export function useAccountHostKeys(accountId: string) {
	return useSuspenseQuery(accountHostKeysQuery(accountId));
}

/** Breaker status per key id; one call per key, non-suspense. */
export function useHostKeysHealth(ids: readonly string[]) {
	return useQueries({
		queries: ids.map((id) => hostKeyHealthQueryOptions(id)),
	});
}

/** The host keys at `hostId` a pool owned by `usableBy` may link. */
export function usableHostKeysQuery(
	usableBy: string | undefined,
	hostId: string,
) {
	const list = hostKeysListQuery({ usable_by: usableBy, host_id: [hostId] });
	return queryOptions({
		...list,
		enabled: hostId !== "",
		placeholderData: keepAcrossScopes(list.queryKey),
	});
}

/** The host keys at `hostId` a pool owned by `usableBy` may link; the last scope's rows while a new scope loads. */
export function useUsableHostKeys(
	usableBy: string | undefined,
	hostId: string,
): UsableList<HostKey> {
	return usableList(useQuery(usableHostKeysQuery(usableBy, hostId)));
}

export function useHostKey(ref: string) {
	return useSuspenseQuery(hostKeyDetailQueryOptions(ref));
}

export function useCreateHostKey() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (body: HostKeyCreate): Promise<HostKey> => {
			const data = unwrap(await apiClient.POST("/host-keys", { body }));
			return data;
		},
		onSuccess: () => {
			invalidateHostKeyDependents(queryClient);
		},
	});
}

export function useUpdateHostKey() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			id,
			body,
		}: {
			id: string;
			body: HostKeyUpdate;
		}): Promise<HostKey> => {
			const data = unwrap(
				await apiClient.PUT("/host-keys/by-id/{id}", {
					params: { path: { id } },
					body,
				}),
			);
			return data;
		},
		onSuccess: () => {
			invalidateHostKeyDependents(queryClient);
		},
	});
}

/** Resolves to the links the delete took from rows that stay (empty on 204). */
export function useDeleteHostKey() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string): Promise<DetachedLinks[]> => {
			const data = unwrap(
				await apiClient.DELETE("/host-keys/by-id/{id}", {
					params: { path: { id } },
				}),
			);
			return data?.detached ?? [];
		},
		onSuccess: () => {
			invalidateHostKeyDependents(queryClient);
		},
	});
}

export type DetectedAccount = components["schemas"]["detectedAccount"];

/** Reads the key's provider org from one cheap host call; never moves the key. */
export function useDetectHostKeyAccount() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string): Promise<DetectedAccount> =>
			unwrap(
				await apiClient.POST("/host-keys/by-id/{id}/detect-account", {
					params: { path: { id } },
				}),
			),
		// It may fill an empty orgId on the key's current account.
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["accounts"] });
		},
	});
}

/** The rows pointing at a credential, each with whether a delete refuses for it. */
export function hostKeyReferencesQueryOptions(id: string) {
	return queryOptions({
		queryKey: ["host-keys", "references", id] as const,
		queryFn: async () =>
			unwrap(
				await apiClient.GET("/host-keys/by-id/{id}/references", {
					params: { path: { id } },
				}),
			),
		enabled: id.length > 0,
		staleTime: 10_000,
	});
}
