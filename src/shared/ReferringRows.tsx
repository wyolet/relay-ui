import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
	kindCount,
	type ReferringKind,
	type ReferringRow,
} from "./referringKinds";
import { useReferringLabels } from "./useReferringLabels";

const LINK = "min-w-0 truncate text-foreground hover:underline";

function RowName({
	row,
	label,
	newTab,
}: {
	row: ReferringRow;
	label: string;
	newTab: boolean;
}) {
	const params = { name: row.name };
	const target = newTab ? "_blank" : undefined;
	switch (row.kind) {
		case "key":
			return (
				<Link to="/keys/$name" params={params} className={LINK} target={target}>
					{label}
				</Link>
			);
		case "service-account":
			return (
				<Link
					to="/service-accounts/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "account":
			return (
				<Link
					to="/accounts/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "host-key":
			return (
				<Link
					to="/host-keys/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "pool":
			return (
				<Link
					to="/pools/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "policy":
			return (
				<Link
					to="/policies/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "budget":
			return (
				<Link
					to="/policies/budgets/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "rate-limit":
			return (
				<Link
					to="/policies/rate-limits/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "policy-binding":
			return (
				<Link
					to="/policy-bindings/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "team":
			return (
				<Link
					to="/teams/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "project":
			return (
				<Link
					to="/projects/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "group":
			return (
				<Link
					to="/groups/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "role":
			return (
				<Link
					to="/roles/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "role-binding":
			return (
				<Link
					to="/role-bindings/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		case "user":
			return (
				<Link
					to="/users/$id"
					params={{ id: row.id }}
					className={LINK}
					target={target}
				>
					{label}
				</Link>
			);
		default:
			return <span className="min-w-0 truncate text-foreground">{label}</span>;
	}
}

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
								<RowName
									row={row}
									label={labels.get(`${row.kind}:${row.id}`) ?? row.name}
									newTab={newTab}
								/>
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
