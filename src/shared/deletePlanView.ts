import type {
	DeletePlan,
	DeletePlanBlock,
	DeletePlanChange,
	DeletePlanDelete,
} from "@/api/hooks/deletePlans";
import {
	kindNoun,
	type ReferringKind,
	type ReferringRow,
	referenceReason,
} from "@/shared/referringKinds";

interface PlanRow {
	kind: string;
	id: string;
	name: string;
	reason: string;
}

/** Rows by kind in the order relay lists them, each row once with every reason. */
function byKind(rows: readonly PlanRow[]): ReferringKind[] {
	const kinds = new Map<string, Map<string, ReferringRow>>();
	for (const r of rows) {
		const group = kinds.get(r.kind) ?? new Map<string, ReferringRow>();
		kinds.set(r.kind, group);
		const row = group.get(r.id);
		if (row) {
			if (!row.reasons.includes(r.reason)) row.reasons.push(r.reason);
			continue;
		}
		group.set(r.id, {
			kind: r.kind,
			id: r.id,
			name: r.name,
			reasons: [r.reason],
			blocks: false,
			detachable: false,
		});
	}
	return [...kinds].map(([kind, group]) => ({
		kind,
		rows: [...group.values()],
		hidden: 0,
	}));
}

export const OTHER_SCOPE_LOSES_ACCESS = "another team or project loses access";

export function deleteReason(row: DeletePlanDelete): string {
	return row.otherScope ? OTHER_SCOPE_LOSES_ACCESS : referenceReason(row.via);
}

const CHANGES: Record<DeletePlanChange["change"], string> = {
	drops_entry: "loses its link to it",
	clears_field: "loses its link to it",
	moves_account: "moves to its holder's own account",
};

export function changeReason(row: DeletePlanChange): string {
	return CHANGES[row.change];
}

const BLOCKS: Record<DeletePlanBlock["reason"], string> = {
	uses_policy: "uses",
	links_budget: "links",
	links_rate_limit: "links",
	links_pool: "links",
	names_secret: "names the secret of",
	required_reference: "needs",
	last_entry: "would be left empty without",
	not_permitted: "you may not change it, and the delete would",
};

/**
 * "uses it" for the target itself, "uses policy indexer-policy" for a row the
 * delete takes with it; one the caller can't see is named by kind.
 */
export function blockReason(row: DeletePlanBlock, targetId: string): string {
	const verb = BLOCKS[row.reason];
	if (row.reason === "not_permitted") return verb;
	if (row.target.id === targetId) return `${verb} it`;
	const name = row.target.name ? ` ${row.target.name}` : " you can't see";
	return `${verb} ${kindNoun(row.target.kind, 1)}${name}`;
}

/** What a delete plan shows: rows that go, rows that change, rows that block it. */
export interface DeletePlanView {
	deletes: ReferringKind[];
	deletesHidden: number;
	/** Rows relay keeps for the target and deletes with it, counted only. */
	implicit: number;
	changes: ReferringKind[];
	changesHidden: number;
	blocks: ReferringKind[];
	blocksHidden: number;
	/** The delete is refused until every block, hidden ones too, is fixed. */
	blocked: boolean;
}

export function deletePlanView(plan: DeletePlan): DeletePlanView {
	const blocks = plan.blocks ?? [];
	return {
		deletes: byKind(
			(plan.deletes ?? []).map((r) => ({ ...r, reason: deleteReason(r) })),
		),
		deletesHidden: plan.deletesHidden,
		implicit: plan.implicit,
		changes: byKind(
			(plan.changes ?? []).map((r) => ({ ...r, reason: changeReason(r) })),
		),
		changesHidden: plan.changesHidden,
		blocks: byKind(
			blocks.map((r) => ({
				...r,
				reason: blockReason(r, plan.target.id ?? ""),
			})),
		),
		blocksHidden: plan.blocksHidden,
		blocked: blocks.length + plan.blocksHidden > 0,
	};
}

/** "Team "Platform" deleted, with 3 rows." */
export function deletedPlanMessage(
	noun: string,
	label: string,
	applied: DeletePlan,
): string {
	const head = `${noun.charAt(0).toUpperCase()}${noun.slice(1)} "${label}" deleted`;
	const n = (applied.deletes ?? []).length + applied.deletesHidden;
	if (n === 0) return `${head}.`;
	return `${head}, with ${n} ${n === 1 ? "row" : "rows"} that went with it.`;
}
