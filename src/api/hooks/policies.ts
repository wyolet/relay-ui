import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { keepAcrossScopes, usableList } from "@/api/hooks/usableList";
import { restoreCaches, swapIntoCaches } from "@/api/optimistic";
import type { DetachedLinks } from "@/api/types/errors";
import type {
	Policy,
	PolicyCreate,
	PolicyListResponse,
	PolicyUpdate,
} from "@/api/types/policy";
import type { components, operations } from "@/api/types.gen";
import { unwrap } from "@/api/unwrap";
import type { UsableList } from "@/lib/workContext";

/** Server-side filter/sort/page params accepted by GET /policies. */
export type PoliciesListParams = NonNullable<
	operations["list_policies"]["parameters"]["query"]
>;

export const policiesListQueryOptions = queryOptions({
	queryKey: ["policies"] as const,
	queryFn: async (): Promise<PolicyListResponse> => {
		const data = unwrap(await apiClient.GET("/policies"));
		return data;
	},
	staleTime: 30_000,
	gcTime: 5 * 60_000,
});

/** The project-owned policies. `owner` filters by kind only, so the owning
 * project is matched here — the one client-side narrowing in this path. */
export function projectPoliciesQueryOptions(projectId: string) {
	return queryOptions({
		queryKey: ["policies", "project", projectId] as const,
		queryFn: async (): Promise<PolicyListResponse> => {
			const data = unwrap(
				await apiClient.GET("/policies", {
					params: { query: { owner: "project" } },
				}),
			);
			return {
				...data,
				items: (data.items ?? []).filter(
					(p) => p.metadata.owner?.id === projectId,
				),
			};
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/** Non-suspending: the project page renders without its policies. */
export function useProjectPolicies(projectId: string) {
	return useQuery({
		...projectPoliciesQueryOptions(projectId),
		enabled: projectId.length > 0,
	});
}

export function policyDetailQueryOptions(name: string) {
	return queryOptions({
		queryKey: ["policies", name] as const,
		queryFn: async (): Promise<Policy> => {
			const data = unwrap(
				await apiClient.GET("/policies/{ref}", {
					params: { path: { ref: name } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

// --- Composed sub-resource views (server-side joins) ---

/** One concrete (provider, model, host) binding this policy grants, with the
 * grant ref(s) that matched it and the limits the policy applies to it. */
export type PolicyModelView = components["schemas"]["PolicyBindingRow"];
/** A model the policy does NOT grant, with the reason (debug view only). */
export type PolicyModelExclusion =
	components["schemas"]["PolicyModelExclusion"];
/** One host this policy can reach, with the host-keys that reach it. */
export type PolicyHostView = components["schemas"]["PolicyHostRow"];
/** One rate-limit rule set this policy references, with its limits + models. */
export type PolicyRateLimitView = components["schemas"]["PolicyRateLimitRow"];
/** A granted model that no rate-limit covers — passes without throttling. */
export type UnthrottledModel = components["schemas"]["UnthrottledModel"];

/** Models the policy grants (resolved server-side), with effective limits. */
export function policyModelsQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["policies", ref, "models"] as const,
		queryFn: async (): Promise<
			components["schemas"]["policyModelsOutBody"]
		> => {
			const data = unwrap(
				await apiClient.GET("/policies/{ref}/models", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/** Debug variant: also returns `excluded` — every model the policy does NOT
 * grant, with the reason. Separate query key so the default view never pays
 * for it; fetched lazily when the user opens the "why excluded" panel. */
export function policyModelsDebugQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["policies", ref, "models", "debug"] as const,
		queryFn: async (): Promise<
			components["schemas"]["policyModelsOutBody"]
		> => {
			const data = unwrap(
				await apiClient.GET("/policies/{ref}/models", {
					params: { path: { ref }, query: { debug: true } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/** Hosts the policy can reach, each with the host-keys that reach it. */
export function policyHostsQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["policies", ref, "hosts"] as const,
		queryFn: async (): Promise<components["schemas"]["policyHostsOutBody"]> => {
			const data = unwrap(
				await apiClient.GET("/policies/{ref}/hosts", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

/** Rate-limit rule sets the policy references, resolved server-side. */
export function policyRateLimitsQueryOptions(ref: string) {
	return queryOptions({
		queryKey: ["policies", ref, "rate-limits"] as const,
		queryFn: async (): Promise<
			components["schemas"]["policyRateLimitsOutBody"]
		> => {
			const data = unwrap(
				await apiClient.GET("/policies/{ref}/rate-limits", {
					params: { path: { ref } },
				}),
			);
			return data;
		},
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

export function usePolicies() {
	return useSuspenseQuery(policiesListQueryOptions);
}

export function policiesListQuery(params: PoliciesListParams) {
	return queryOptions({
		queryKey: ["policies", "list", params] as const,
		queryFn: async (): Promise<PolicyListResponse> =>
			unwrap(await apiClient.GET("/policies", { params: { query: params } })),
		staleTime: 30_000,
		gcTime: 5 * 60_000,
	});
}

export function usablePoliciesQuery(usableBy: string | undefined) {
	const list = policiesListQuery({ usable_by: usableBy });
	return queryOptions({
		...list,
		placeholderData: keepAcrossScopes(list.queryKey),
	});
}

/** The policies an account owned by `usableBy` may name; the last scope's rows while a new scope loads. */
export function useUsablePolicies(
	usableBy: string | undefined,
): UsableList<Policy> {
	return usableList(useQuery(usablePoliciesQuery(usableBy)));
}

export function usePolicy(name: string) {
	return useSuspenseQuery(policyDetailQueryOptions(name));
}

export function useCreatePolicy() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (body: PolicyCreate): Promise<Policy> => {
			const data = unwrap(
				await apiClient.POST("/policies", {
					body,
				}),
			);
			return data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["policies"] });
		},
	});
}

export function useUpdatePolicy() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			id,
			body,
		}: {
			id: string;
			body: PolicyUpdate;
		}): Promise<Policy> => {
			return unwrap(
				await apiClient.PUT("/policies/by-id/{id}", {
					params: { path: { id } },
					body,
				}),
			);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["policies"] });
		},
	});
}

/** Turns a policy on or off; the switch flips before the save lands. */
export function useSetPolicyEnabled() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			policy,
			enabled,
		}: {
			policy: Policy;
			enabled: boolean;
		}): Promise<Policy> =>
			unwrap(
				await apiClient.PUT("/policies/by-id/{id}", {
					params: { path: { id: policy.metadata.id ?? "" } },
					body: {
						metadata: policy.metadata,
						spec: { ...policy.spec, enabled },
					},
				}),
			),
		onMutate: async ({ policy, enabled }) => {
			await queryClient.cancelQueries({ queryKey: ["policies"] });
			const next = { ...policy, spec: { ...policy.spec, enabled } };
			return { snapshot: swapIntoCaches(queryClient, ["policies"], next) };
		},
		onSuccess: (saved) => {
			swapIntoCaches(queryClient, ["policies"], saved);
		},
		onError: (_err, _vars, context) => {
			if (context) restoreCaches(queryClient, context.snapshot);
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: ["policies"] });
		},
	});
}

type DuplicatePolicyBody = Pick<
	components["schemas"]["duplicatePolicyBody"],
	"displayName" | "owner"
>;

/** Copies a policy (same spec and links, bound to nothing) under a new slug; `displayName` and `owner` default as the endpoint says. */
export function useDuplicatePolicy() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			ref,
			...body
		}: { ref: string } & DuplicatePolicyBody): Promise<Policy> =>
			unwrap(
				await apiClient.POST("/policies/{ref}/duplicate", {
					params: { path: { ref } },
					body,
				}),
			),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["policies"] });
		},
	});
}

/** Resolves to the links the delete took from rows that stay (empty on 204). */
export function useDeletePolicy() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string): Promise<DetachedLinks[]> => {
			const data = unwrap(
				await apiClient.DELETE("/policies/by-id/{id}", {
					params: { path: { id } },
				}),
			);
			return data?.detached ?? [];
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["policies"] });
		},
	});
}

export function policyReferencesQueryOptions(id: string) {
	return queryOptions({
		queryKey: ["policies", "references", id] as const,
		queryFn: async () => {
			const data = unwrap(
				await apiClient.GET("/policies/by-id/{id}/references", {
					params: { path: { id } },
				}),
			);
			return data;
		},
		enabled: id.length > 0,
		staleTime: 10_000,
	});
}

export function usePolicyReferences(id: string | undefined) {
	return useSuspenseQuery(policyReferencesQueryOptions(id ?? ""));
}
