import type { ReactNode } from "react";
import { ResourceLink } from "./ResourceLink";
import {
	kindCount,
	type ReferringKind,
	type ReferringRow,
} from "./referringKinds";
import { useReferringLabels } from "./useReferringLabels";

/** "Owned by it, runs under it". */
function reasonText(reasons: readonly string[]): string {
	const text = reasons.join(", ");
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Rows that point at a resource, by kind: each row by its name, linked, with
 * how it points at the resource in words. `marker` adds a note to a row, such
 * as whether a delete could unlink it.
 */
export function ReferringRows({
	kinds,
	marker,
	newTab = false,
}: {
	kinds: readonly ReferringKind[];
	marker?: (row: ReferringRow) => ReactNode;
	/** Rows open in a new tab, so the view listing them stays as it is. */
	newTab?: boolean;
}) {
	const labels = useReferringLabels(kinds);
	return (
		<div className="grid gap-4">
			{kinds.map((k) => (
				<section key={k.kind} className="grid gap-1">
					<h3 className="text-foot font-medium text-ink-3">{kindCount(k)}</h3>
					<ul className="divide-y divide-rule">
						{k.rows.map((row) => (
							<li
								key={row.id}
								className="flex items-baseline justify-between gap-4 py-1.5 text-label"
							>
								<ResourceLink
									kind={row.kind}
									id={row.id}
									name={row.name}
									newTab={newTab}
								>
									{labels.get(`${row.kind}:${row.id}`) ?? row.name}
								</ResourceLink>
								<span className="shrink-0 text-right text-meta text-ink-2">
									{reasonText(row.reasons)}
									{marker?.(row)}
								</span>
							</li>
						))}
						{k.hidden > 0 && (
							<li className="py-1.5 text-meta text-ink-3">
								{k.hidden} more you can't see
							</li>
						)}
					</ul>
				</section>
			))}
		</div>
	);
}
