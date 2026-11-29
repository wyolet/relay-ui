import { useEffect, useState } from "react";
import { isResourceInUse } from "@/api/types/errors";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { DeleteBlockers } from "@/shared/DeleteBlockers";
import { blockerKinds, type ReferringKind } from "@/shared/referringKinds";
import { Spinner } from "@/shared/Spinner";
import { TypedConfirmField } from "@/shared/TypedConfirmField";

interface DeleteConfirmProps {
	resourceName: string;
	onConfirm: () => void;
	onCancel: () => void;
	isPending?: boolean;
	/** The delete mutation's error; a resource_in_use refusal lists its blockers here. */
	error?: unknown;
	/** Extra warning shown above the typed-confirm field. */
	description?: string;
	/** What the delete refuses for, from a check before it; the name is asked only once nothing does. */
	blocking?: readonly ReferringKind[];
	/** The check before the delete is still out. */
	checking?: boolean;
}

export function DeleteConfirm({
	resourceName,
	onConfirm,
	onCancel,
	isPending = false,
	error,
	description,
	blocking = [],
	checking = false,
}: DeleteConfirmProps) {
	const [typed, setTyped] = useState("");

	// biome-ignore lint/correctness/useExhaustiveDependencies: reset typed value when the dialog targets a different resource
	useEffect(() => {
		setTyped("");
	}, [resourceName]);

	const matches = typed === resourceName;
	const kinds =
		blocking.length > 0
			? blocking
			: isResourceInUse(error)
				? blockerKinds(error.blockers)
				: [];
	const askName = !checking && kinds.length === 0;

	return (
		<Dialog open onOpenChange={(next) => !next && !isPending && onCancel()}>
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
				{checking ? (
					<div
						role="status"
						className="flex items-center gap-2 py-2 text-meta text-ink-2"
					>
						<Spinner />
						Checking what uses it
					</div>
				) : kinds.length > 0 ? (
					<DeleteBlockers kinds={kinds} live={blocking.length > 0} />
				) : (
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
						onClick={onCancel}
						disabled={isPending}
					>
						Cancel
					</Button>
					<Button
						type="button"
						variant="destructive"
						onClick={onConfirm}
						disabled={!askName || !matches || isPending}
					>
						{isPending ? "Deleting…" : "Delete"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
