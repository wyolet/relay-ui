import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Section } from "@/shared/Section";

/** The block's shortcut, at the right of its heading. */
export const BLOCK_ACTION = buttonVariants({ variant: "default", size: "sm" });

export interface BlockLine {
	id: string;
	name: ReactNode;
	/** A quiet fact between the name and the value: an owner, a status. */
	detail?: ReactNode;
	value: ReactNode;
}

/**
 * A dashboard block: a titled list of its top rows with one figure each, its
 * shortcut as the heading's action, and a link to the full list below.
 */
export function Block({
	title,
	meta,
	action,
	lines,
	empty,
	foot,
}: {
	title: string;
	meta?: ReactNode;
	action?: ReactNode;
	lines: readonly BlockLine[];
	/** What an empty block says, and what its shortcut would make. */
	empty: string;
	foot: ReactNode;
}) {
	return (
		<Section title={title} meta={meta} aside={action}>
			{lines.length === 0 ? (
				<p className="text-label text-ink-2">{empty}</p>
			) : (
				<div className="grid grid-cols-[minmax(10rem,1fr)_auto_minmax(0,max-content)] gap-x-5">
					{lines.map((l) => (
						<div
							key={l.id}
							className="col-span-3 grid grid-cols-subgrid items-center border-b border-rule py-2.5 text-label tabular-nums"
						>
							<span className="min-w-0 truncate text-foreground">{l.name}</span>
							<span className="flex min-w-0 justify-end text-ink-2">
								{l.detail}
							</span>
							<span className="min-w-0 truncate text-right font-medium text-foreground">
								{l.value}
							</span>
						</div>
					))}
					<div className="col-span-3 flex justify-end pt-2.5 text-meta text-ink-3">
						{foot}
					</div>
				</div>
			)}
		</Section>
	);
}
