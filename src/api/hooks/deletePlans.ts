import {
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { ApiError } from "@/api/types/errors";
import type { components } from "@/api/types.gen";
import { unwrap } from "@/api/unwrap";

export type DeletePlan = components["schemas"]["DeletePlan"];
export type DeletePlanDelete = components["schemas"]["DeletePlanDelete"];
export type DeletePlanChange = components["schemas"]["DeletePlanChange"];
export type DeletePlanBlock = components["schemas"]["DeletePlanBlock"];

/** The kinds relay plans a delete for, as API plurals. */
export type DeletePlanKind =
	| "accounts"
	| "budgets"
	| "groups"
	| "host-bindings"
	| "host-keys"
	| "hosts"
	| "keys"
	| "models"
	| "policies"
	| "pools"
	| "pricings"
	| "projects"
	| "providers"
	| "rate-limits"
	| "role-bindings"
	| "roles"
	| "service-accounts"
	| "teams";

function planPath<K extends DeletePlanKind>(kind: K) {
	return `/${kind}/by-id/{id}/delete-plan` as const;
}

/**
 * Applying a plan refused with nothing written: `plan` is relay's plan as it
 * is now when the rows changed (delete_plan_changed) or something blocks
 * (resource_in_use).
 */
export class DeletePlanRefusal extends ApiError {
	readonly plan: DeletePlan | undefined;

	constructor(
		status: number,
		body: components["schemas"]["deletePlanConflictBody"],
	) {
		super(status, body.error);
		this.name = "DeletePlanRefusal";
		this.plan = body.plan;
	}
}

/** What deleting the row would delete, change and be blocked by; read fresh each time. */
export function deletePlanQuery(kind: DeletePlanKind, id: string) {
	return queryOptions({
		queryKey: ["delete-plan", kind, id] as const,
		queryFn: async (): Promise<DeletePlan> =>
			unwrap(await apiClient.GET(planPath(kind), { params: { path: { id } } })),
		enabled: id.length > 0,
		staleTime: 0,
		gcTime: 0,
		retry: false,
		refetchOnWindowFocus: "always",
	});
}

/**
 * Applies the plan the fingerprint names; resolves to the plan as applied.
 * A delete reaches rows of many kinds, so every cached read but the plan's
 * own is marked stale.
 */
export function useApplyDeletePlan(kind: DeletePlanKind) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			id,
			fingerprint,
		}: {
			id: string;
			fingerprint: string;
		}): Promise<DeletePlan> => {
			const result = await apiClient.POST(planPath(kind), {
				params: { path: { id } },
				body: { fingerprint },
			});
			if (result.error && "plan" in result.error) {
				throw new DeletePlanRefusal(result.response.status, result.error);
			}
			return unwrap(result);
		},
		onSuccess: () =>
			void queryClient.invalidateQueries({
				predicate: (q) => q.queryKey[0] !== "delete-plan",
			}),
	});
}
