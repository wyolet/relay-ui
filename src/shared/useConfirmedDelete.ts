import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
	type DeletePlanKind,
	DeletePlanRefusal,
	deletePlanQuery,
	useApplyDeletePlan,
} from "@/api/hooks/deletePlans";
import { ApiError } from "@/api/types/errors";
import { deletedPlanMessage, deletePlanView } from "@/shared/deletePlanView";
import { toast } from "@/shared/Toast";

export interface DeleteTarget {
	id: string;
	/** Slug the user types to confirm. */
	name: string;
	label: string;
}

/**
 * Drives a typed-confirm delete through relay's delete plan: the dialog first
 * lists what goes with the target, what changes and what blocks it, read
 * again when the tab regains focus. Confirming applies that plan; when the
 * rows changed meanwhile relay answers the new plan, which the dialog shows
 * and asks for again.
 */
export function useConfirmedDelete(
	kind: DeletePlanKind,
	{ noun, onDeleted }: { noun: string; onDeleted?: () => void },
) {
	const [target, setTarget] = useState<DeleteTarget | null>(null);
	const queryClient = useQueryClient();
	const planQuery = deletePlanQuery(kind, target?.id ?? "");
	const read = useQuery({ ...planQuery, enabled: target !== null });
	const apply = useApplyDeletePlan(kind);

	function request(next: DeleteTarget) {
		apply.reset();
		setTarget(next);
	}

	function cancel() {
		apply.reset();
		setTarget(null);
	}

	async function confirm() {
		const plan = read.data;
		if (!target || !plan) return;
		try {
			const applied = await apply.mutateAsync({
				id: target.id,
				fingerprint: plan.fingerprint,
			});
			setTarget(null);
			toast("success", deletedPlanMessage(noun, target.label, applied));
			onDeleted?.();
		} catch (err) {
			if (err instanceof DeletePlanRefusal && err.plan) {
				queryClient.setQueryData(planQuery.queryKey, err.plan);
				return;
			}
			toast(
				"error",
				err instanceof ApiError
					? err.body.message
					: `Failed to delete ${noun}.`,
			);
		}
	}

	const changedSinceRead =
		apply.error instanceof DeletePlanRefusal &&
		apply.error.body.code === "delete_plan_changed";

	return {
		target,
		request,
		cancel,
		confirm,
		isPending: apply.isPending,
		/** What the delete takes, changes and is blocked by; undefined until read. */
		plan: read.data ? deletePlanView(read.data) : undefined,
		/** Ties the typed name to the plan it confirmed. */
		planFingerprint: read.data?.fingerprint,
		/** Relay refused to plan it: the caller may not delete the target. */
		planError: read.error,
		/** The rows changed after the dialog read them; it shows relay's new plan. */
		changedSinceRead,
		checking: target !== null && read.isPending,
	};
}
