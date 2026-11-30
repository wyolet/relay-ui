import type { BlockerGroup } from "@/api/types/errors";
import type { components } from "@/api/types.gen";

type Reference = components["schemas"]["referenceItem"];

/** A row that points at the target, once however many of its fields do. */
export interface ReferringRow {
	kind: string;
	id: string;
	/** Slug, for the link to its page and until its label loads. */
	name: string;
	/** How it points at the target, in words: "owned by it", "draws on it". */
	reasons: string[];
	/** A delete of the target refuses while it points at it. */
	blocks: boolean;
	/** Relay can make it let go of the target (POST …/detach). */
	detachable: boolean;
}

export interface ReferringKind {
	kind: string;
	rows: ReferringRow[];
	/** Rows of the kind the caller may not see. */
	hidden: number;
}

const NOUNS: Record<string, readonly [string, string]> = {
	account: ["account", "accounts"],
	budget: ["budget", "budgets"],
	group: ["group", "groups"],
	host: ["host", "hosts"],
	"host-key": ["credential", "credentials"],
	key: ["API key", "API keys"],
	model: ["model", "models"],
	overlay: ["overlay", "overlays"],
	policy: ["policy", "policies"],
	"policy-binding": ["policy binding", "policy bindings"],
	pool: ["pool", "pools"],
	pricing: ["rate sheet", "rate sheets"],
	project: ["project", "projects"],
	"rate-limit": ["rate limit", "rate limits"],
	role: ["role", "roles"],
	"role-binding": ["role binding", "role bindings"],
	"service-account": ["service account", "service accounts"],
	settings: ["setting", "settings"],
	team: ["team", "teams"],
	user: ["user", "users"],
};

/** "API key" or "API keys" for a kind as relay names it (an API singular). */
export function kindNoun(kind: string, count: number): string {
	const nouns = NOUNS[kind];
	if (!nouns) return kind;
	return count === 1 ? nouns[0] : nouns[1];
}

/** "2 API keys": the kind's count, hidden rows included. */
export function kindCount(group: ReferringKind): string {
	const n = group.rows.length + group.hidden;
	return `${n} ${kindNoun(group.kind, n)}`;
}

const REASONS: Record<string, string> = {
	"metadata.owner.id": "owned by it",
	"spec.accountId": "runs under it",
	"spec.accountIds": "lists it",
	"spec.credentialIds": "uses it",
	"spec.hostId": "sits at it",
	"spec.modelId": "routes to it",
	"spec.targetModels": "routes to it",
	"spec.policyId": "follows it",
	"spec.poolIds": "draws on it",
	"spec.pricingId": "priced by it",
	"spec.principal.id": "issued to it",
	"spec.projectId": "belongs to it",
	"spec.teamId": "belongs to it",
	"spec.roleId": "grants it",
	"spec.scope": "applies in it",
	"spec.sourceAccountId": "shared from it",
	"spec.subjects": "names it",
};

/** How a row's field points at the target, in words; an unknown field still reads. */
export function referenceReason(field: string): string {
	return REASONS[field] ?? "points at it";
}

interface Link {
	kind: string;
	id: string;
	name: string;
	field: string;
	blocks: boolean;
	detachable: boolean;
}

function group(links: readonly Link[], hidden: ReadonlyMap<string, number>) {
	const kinds = new Map<string, Map<string, ReferringRow>>();
	for (const l of links) {
		const rows = kinds.get(l.kind) ?? new Map<string, ReferringRow>();
		kinds.set(l.kind, rows);
		const reason = referenceReason(l.field);
		const row = rows.get(l.id);
		if (!row) {
			rows.set(l.id, {
				kind: l.kind,
				id: l.id,
				name: l.name,
				reasons: [reason],
				blocks: l.blocks,
				detachable: l.detachable,
			});
			continue;
		}
		if (!row.reasons.includes(reason)) row.reasons.push(reason);
		row.blocks ||= l.blocks;
		row.detachable &&= l.detachable;
	}
	for (const kind of hidden.keys())
		if (!kinds.has(kind)) kinds.set(kind, new Map());
	return [...kinds].map(([kind, rows]) => ({
		kind,
		rows: [...rows.values()],
		hidden: hidden.get(kind) ?? 0,
	}));
}

/**
 * A refused delete's blockers as rows by kind, each row once with every way it
 * points at the target. Hidden rows can't be matched across fields, so a kind
 * counts the most any one field hid.
 */
export function blockerKinds(groups: readonly BlockerGroup[]): ReferringKind[] {
	const hidden = new Map<string, number>();
	for (const g of groups)
		hidden.set(g.kind, Math.max(hidden.get(g.kind) ?? 0, g.hidden));
	return group(
		groups.flatMap((g) =>
			(g.items ?? []).map((item) => ({
				kind: g.kind,
				id: item.id,
				name: item.name,
				field: g.field,
				blocks: true,
				detachable: g.detachable,
			})),
		),
		hidden,
	);
}

/** A references read as rows by kind, each row once. */
export function referenceKinds(
	items: readonly Reference[] | null | undefined,
): ReferringKind[] {
	return group(
		(items ?? []).map((r) => ({
			kind: r.kind,
			id: r.id,
			name: r.name,
			field: r.via,
			blocks: r.blocks,
			detachable: r.detachable,
		})),
		new Map(),
	);
}

/** The rows of a references read that a delete of the target refuses for. */
export function blockingKinds(
	items: readonly Reference[] | null | undefined,
): ReferringKind[] {
	return referenceKinds((items ?? []).filter((r) => r.blocks));
}
