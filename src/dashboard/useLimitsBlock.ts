import { useBudgets } from "@/api/hooks/budgets";
import { useRateLimits } from "@/api/hooks/ratelimits";
import { useOwnerFilter } from "@/hooks/useOwnerFilter";
import { BLOCK_ROWS } from "./blockRows";
import { type LimitRow, limitCounts, limitRows } from "./limitRows";

/** The workspace's spend caps and rate limits with what each caps. */
export function useLimitsBlock(): {
	rows: LimitRow[];
	more: number;
	counts: string;
} {
	const { data: budgets } = useBudgets();
	const { data: rateLimits } = useRateLimits();
	const rows = limitRows(
		useOwnerFilter(budgets.items ?? []).visible,
		useOwnerFilter(rateLimits.items ?? []).visible,
	);
	return {
		rows: rows.slice(0, BLOCK_ROWS),
		more: Math.max(rows.length - BLOCK_ROWS, 0),
		counts: limitCounts(rows),
	};
}
