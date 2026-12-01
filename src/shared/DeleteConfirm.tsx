import { useEffect, useState } from "react";
import { ApiError } from "@/api/types/errors";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { DeletePlanRows } from "@/shared/DeletePlanRows";
import { Spinner } from "@/shared/Spinner";
import { TypedConfirmField } from "@/shared/TypedConfirmField";
import type { useConfirmedDelete } from "@/shared/useConfirmedDelete";

/**
 * The typed-confirm dialog of a {@link useConfirmedDelete} flow, open while it
 * has a target: relay's plan first, then the name, asked only once nothing
 * blocks the delete.
 */
export function DeleteConfirm({
	del,
	description,
}: {
	del: ReturnType<typeof useConfirmedDelete>;
	/** Extra warning shown above the plan. */
	description?: string;
}) {
	const [typed, setTyped] = useState("");
	const resourceName = del.target?.name ?? "";

	// biome-ignore lint/correctness/useExhaustiveDependencies: the typed name confirms one plan of one resource
	useEffect(() => {
		setTyped("");
	}, [resourceName, del.planFingerprint]);

	if (!del.target) return null;
	const { plan, planError, isPending } = del;
	const askName = plan !== undefined && !plan.blocked;

	return (
		<Dialog open onOpenChange={(next) => !next && !isPending && del.cancel()}>
			<DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Delete "{resourceName}"?</DialogTitle>
					<DialogDescription>
						{askName ? (
							<>
								This action cannot be undone. Type{" "}
								<code className="font-mono text-foreground/80">
									{resourceName}
								</code>{" "}
								to confirm.
							</>
						) : (
							"This action cannot be undone."
						)}
					</DialogDescription>
				</DialogHeader>
				{description && (
					<p className="text-sm text-muted-foreground">{description}</p>
				)}
				{del.checking ? (
					<div
						role="status"
						className="flex items-center gap-2 py-2 text-meta text-ink-2"
					>
						<Spinner />
						Checking what the delete takes
					</div>
				) : planError ? (
					<p role="alert" className="text-sm text-destructive">
						{planError instanceof ApiError
							? planError.body.message
							: "Couldn't check what the delete takes."}
					</p>
				) : (
					plan && <DeletePlanRows plan={plan} changed={del.changedSinceRead} />
				)}
				{askName && (
					<TypedConfirmField
						expected={resourceName}
						value={typed}
						onChange={setTyped}
						label="Resource name"
					/>
				)}
				<DialogFooter>
					<Button
						type="button"
						variant="ghost"
						onClick={del.cancel}
						disabled={isPending}
					>
						Cancel
					</Button>
					<Button
						type="button"
						variant="destructive"
						onClick={() => void del.confirm()}
						disabled={!askName || typed !== resourceName || isPending}
					>
						{isPending ? "Deleting…" : "Delete"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
