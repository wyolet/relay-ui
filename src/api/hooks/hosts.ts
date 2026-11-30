import {
	queryOptions,
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import type { DetachedLinks } from "@/api/types/errors";
import type { Host, HostListResponse, HostUpdate } from "@/api/types/host";
import type { components } from "@/api/types.gen";
import { unwrap } from "@/api/unwrap";

/** One model this host serves: binding + the pricing attached to it. */
export type HostModelRow = components["schemas"]["HostModelRow"];
type HostModelsResponse = components["schemas"]["hostModelsOutBody"];

export const hostsListQueryOptions = queryOptions({
	queryKey: ["hosts"] as const,
	queryFn: async (): Promise<HostListResponse> => {
		const data = unwrap(await apiClient.GET("/hosts"));
		return data;
	},
	staleTime: 30_000,
	gcTime: 5 * 60_000,
});

export function hostDetailQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["hosts", ref] as const,
		queryFn: async (): Promise<Host> => {
			const data = unwrap(
				await apiClient.GET("/hosts/{ref}", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/**
 * The models a host serves, each with its binding and attached pricing — the
 * authoritative rate source for exact (model, host) cost attribution.
 * `ref` accepts a slug or UUIDv7 id.
 */
export function hostModelsQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["hosts", ref, "models"] as const,
		queryFn: async (): Promise<HostModelsResponse> => {
			const data = unwrap(
				await apiClient.GET("/hosts/{ref}/models", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/**
 * A host's enabled state feeds the picker catalog, the binding graph, and the
 * server-side joins resolving which hosts each policy reaches and each model is
 * served on.
 */
function invalidateHostDependents(
	queryClient: ReturnType<typeof useQueryClient>,
): void {
	for (const key of [
		["hosts"],
		["catalog"],
		["host-bindings"],
		["policies"],
		["models"],
	]) {
		void queryClient.invalidateQueries({ queryKey: key });
	}
}

export function useHosts() {
	return useSuspenseQuery(hostsListQueryOptions);
}

export function useHost(ref: string) {
	return useSuspenseQuery(hostDetailQueryOptions(ref));
}

export function useUpdateHost() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			id,
			body,
		}: {
			id: string;
			body: HostUpdate;
		}): Promise<Host> => {
			return unwrap(
				await apiClient.PUT("/hosts/by-id/{id}", {
					params: { path: { id } },
					body,
				}),
			);
		},
		onSuccess: () => {
			invalidateHostDependents(queryClient);
		},
	});
}

/** Resolves to the links the delete took from rows that stay (empty on 204). */
export function useDeleteHost() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string): Promise<DetachedLinks[]> => {
			const data = unwrap(
				await apiClient.DELETE("/hosts/by-id/{id}", {
					params: { path: { id } },
				}),
			);
			return data?.detached ?? [];
		},
		onSuccess: () => {
			invalidateHostDependents(queryClient);
		},
	});
}

export type HostPolicies = components["schemas"]["hostPoliciesOutBody"];

/** The host's tier presets: policies it owns, ready to bind to an account. */
export function hostPoliciesQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["hosts", ref, "policies"] as const,
		queryFn: async (): Promise<HostPolicies> =>
			unwrap(
				await apiClient.GET("/hosts/{ref}/policies", {
					params: { path: { ref } },
				}),
			),
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

export function useHostPolicies(ref: string) {
	return useSuspenseQuery(hostPoliciesQueryOptions(ref));
}

/** The rows pointing at a host, each with whether a delete refuses for it. */
export function hostReferencesQueryOptions(id: string) {
	return queryOptions({
		queryKey: ["hosts", "references", id] as const,
		queryFn: async () =>
			unwrap(
				await apiClient.GET("/hosts/by-id/{id}/references", {
					params: { path: { id } },
				}),
			),
		enabled: id.length > 0,
		staleTime: 10_000,
	});
}
