import type { UsageGroupStat } from "@/api/hooks/usage";
import { fmtMoneyCompact } from "@/usage/format";

/** The usage facts a block ranks and prints from one group. */
export type SpendUsage = Pick<
	UsageGroupStat,
	"key" | "requests" | "cost" | "lastSeen"
>;

/** A block's row before ranking: an id to join usage on and a label to tie-break. */
export interface RankItem {
	id: string;
	label: string;
}

function spendOf(usage: SpendUsage | undefined): number {
	return usage?.cost.usd ?? 0;
}

/** Rows joined with their period usage, by spend, then requests, then label. */
export function rankBySpend<T extends RankItem>(
	items: readonly T[],
	groups: readonly SpendUsage[],
): (T & { usage?: SpendUsage })[] {
	const usage = new Map(groups.map((g) => [g.key, g]));
	return items
		.map((item): T & { usage?: SpendUsage } => {
			const found = usage.get(item.id);
			return found ? { ...item, usage: found } : { ...item };
		})
		.sort(
			(a, b) =>
				spendOf(b.usage) - spendOf(a.usage) ||
				(b.usage?.requests ?? 0) - (a.usage?.requests ?? 0) ||
				a.label.localeCompare(b.label),
		);
}

/** The period's spend, or a dash when the row sent nothing priced. */
export function spendText(usage: SpendUsage | undefined): string {
	return usage?.cost.usd != null ? fmtMoneyCompact(usage.cost.usd, "USD") : "—";
}
