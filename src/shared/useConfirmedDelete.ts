import {
	type FetchQueryOptions,
	type QueryKey,
	type UseMutationResult,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import {
	ApiError,
	type DetachedLinks,
	isResourceInUse,
} from "@/api/types/errors";
import type { components } from "@/api/types.gen";
import { deletedMessage } from "@/shared/deleteOutcome";
import {
	blockerKinds,
	blockingKinds,
	type ReferringKind,
} from "@/shared/referringKinds";
import { toast } from "@/shared/Toast";

type References = components["schemas"]["referencesOutputBody"];

export interface DeleteTarget {
	id: string;
	/** Slug the user types to confirm. */
	name: string;
	label: string;
}

type DeleteMutation = Pick<
	UseMutationResult<DetachedLinks[], Error, string>,
	"mutateAsync" | "isPending" | "error" | "reset"
>;

/**
 * Drives a typed-confirm delete. With the kind's references query, the dialog
 * first lists what a delete would refuse for, read again when the tab regains
 * focus; a resource_in_use refusal keeps the dialog open with its blockers; a
 * delete that unlinked rows names them in the toast.
 */
export function useConfirmedDelete<K extends QueryKey>(
	mutation: DeleteMutation,
	{
		noun,
		onDeleted,
		references,
	}: {
		noun: string;
		onDeleted?: () => void;
		/** The kind's references query, as its hooks module exports it. */
		references?: (
			id: string,
		) => FetchQueryOptions<References, Error, References, K>;
	},
) {
	const [target, setTarget] = useState<DeleteTarget | null>(null);
	const queryClient = useQueryClient();
	const targetId = target?.id ?? "";
	const check = useQuery({
		queryKey: ["delete-check", noun, targetId] as const,
		queryFn: () =>
			references
				? queryClient.fetchQuery({ ...references(targetId), staleTime: 0 })
				: Promise.resolve<References>({ items: [] }),
		enabled: target !== null && references !== undefined,
		staleTime: 0,
		refetchOnWindowFocus: "always",
	});

	function request(next: DeleteTarget) {
		mutation.reset();
		setTarget(next);
	}

	function cancel() {
		mutation.reset();
		setTarget(null);
	}

	async function confirm() {
		if (!target) return;
		try {
			const detached = await mutation.mutateAsync(target.id);
			setTarget(null);
			toast("success", deletedMessage(noun, target.label, detached));
			onDeleted?.();
		} catch (err) {
			if (isResourceInUse(err)) return;
			toast(
				"error",
				err instanceof ApiError
					? err.body.message
					: `Failed to delete ${noun}.`,
			);
		}
	}

	const refused = isResourceInUse(mutation.error)
		? blockerKinds(mutation.error.blockers)
		: [];
	const blocking: ReferringKind[] =
		refused.length > 0 ? refused : blockingKinds(check.data?.items);

	return {
		target,
		request,
		cancel,
		confirm,
		isPending: mutation.isPending,
		error: mutation.error,
		/** The rows the delete refuses for: the check's, or a refusal's. */
		blocking,
		/** The first check is still out. */
		checking: references !== undefined && target !== null && check.isPending,
	};
}
