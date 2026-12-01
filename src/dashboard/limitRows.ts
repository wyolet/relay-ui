import type { Budget } from "@/api/hooks/budgets";
import type { RateLimit } from "@/api/types/ratelimit";
import type { components } from "@/api/types.gen";
import { capText } from "@/budgets/budgetFormat";
import { displayLabel } from "@/lib/displayLabel";
import { fmtUsd } from "@/lib/limitsFormat";
import { originOf } from "@/lib/ownerFilter";
import { formatRulesShort } from "@/lib/rateLimitFormat";

type Owner = components["schemas"]["Owner"];

export interface LimitRow {
	kind: "budget" | "rateLimit";
	id: string;
	/** Slug, for the link to its page. */
	name: string;
	label: string;
	owner?: Owner;
	/** The cap as one phrase: "$50 per month", "1k RPM, 100k TPM". */
	cap: string;
}

function row(kind: LimitRow["kind"], r: Budget | RateLimit, cap: string) {
	const id = r.metadata.id;
	if (!id) return [];
	const owner = r.metadata.owner;
	return [
		{
			kind,
			id,
			name: r.metadata.name,
			label: displayLabel(r.metadata),
			...(owner ? { owner } : {}),
			cap,
		},
	];
}

const custom = (r: Budget | RateLimit) =>
	originOf(r.metadata.owner) === "custom";

/**
 * The relay's own spend caps, then its rate limits, each by label. Catalog
 * presets and system limits stay out, as the Policies page's default shows
 * them; so do disabled rate limits, which enforce nothing.
 */
export function limitRows(
	budgets: readonly Budget[],
	rateLimits: readonly RateLimit[],
): LimitRow[] {
	const byLabel = (a: LimitRow, b: LimitRow) => a.label.localeCompare(b.label);
	return [
		...budgets
			.filter(custom)
			.flatMap((b) => row("budget", b, capText(b.spec, fmtUsd)))
			.sort(byLabel),
		...rateLimits
			.filter((r) => custom(r) && r.spec.enabled !== false)
			.flatMap((r) =>
				row("rateLimit", r, formatRulesShort(r.spec.rules).join(", ")),
			)
			.sort(byLabel),
	];
}

/** "2 spend caps, 3 rate limits": what the block holds, zero kinds left out. */
export function limitCounts(rows: readonly LimitRow[]): string {
	const caps = rows.filter((r) => r.kind === "budget").length;
	const rates = rows.length - caps;
	const parts = [
		caps > 0 && `${caps} spend ${caps === 1 ? "cap" : "caps"}`,
		rates > 0 && `${rates} rate ${rates === 1 ? "limit" : "limits"}`,
	].filter((p): p is string => typeof p === "string");
	return parts.join(", ");
}
