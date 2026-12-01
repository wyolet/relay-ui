import type { Account } from "@/api/hooks/accounts";
import type { Pool } from "@/api/hooks/pools";
import type { Key } from "@/api/types/key";
import type { Policy } from "@/api/types/policy";
import { AGENT_SA_TYPE, SA_TYPE_LABEL } from "@/lib/agentLabel";
import { displayLabel } from "@/lib/displayLabel";

export function isAgent(labels: Record<string, string> | undefined): boolean {
	return labels?.[SA_TYPE_LABEL] === AGENT_SA_TYPE;
}

/** One delete of an agent's removal, in the order relay accepts them. */
export type RemovalWrite = { id: string; label: string } & (
	| { kind: "key"; keyId: string }
	| { kind: "serviceAccount"; serviceAccountId: string }
	| { kind: "policy"; policyId: string }
	| { kind: "pool"; poolId: string }
);

/** A policy or pool labelled for the agent that stays. */
export interface KeptRow {
	kind: "policy" | "pool";
	id: string;
	label: string;
	reason: string;
	/** Another row still uses it, so it can't be ticked for deletion. */
	inUse: boolean;
}

export interface RemovalPlan {
	deletes: RemovalWrite[];
	kept: KeptRow[];
}

export interface RemovalInput {
	serviceAccount: { id: string; label: string };
	keys: readonly Key[];
	/** The service account's own account; none once relay has closed it. */
	account: Account | undefined;
	/** Every visible account, to find who else names a labelled policy. */
	accounts: readonly Account[];
	/** Policies labelled `agent-id=<service account id>`. */
	labelledPolicies: readonly Policy[];
	/** Pools labelled `agent-id=<service account id>`. */
	labelledPools: readonly Pool[];
	/** Every visible policy, to find who else links a labelled pool. */
	policies: readonly Policy[];
	/** Labelled policy and pool ids the user unticked. */
	keptIds: ReadonlySet<string>;
}

function plural(n: number, noun: string): string {
	return `${n} other ${noun}${n === 1 ? "" : "s"}`;
}

/**
 * Relay refuses the service account while a key names it, and a policy while
 * an account names it; the service account's account goes with it. A pool
 * deleted under a policy that links it leaves a dead id in that policy. Hence
 * keys, service account, policies, pools.
 */
export function agentRemovalPlan(input: RemovalInput): RemovalPlan {
	const accountId = input.account?.metadata.id;
	const kept: KeptRow[] = [];

	const keys = input.keys.flatMap((k): RemovalWrite[] =>
		k.metadata.id
			? [
					{
						kind: "key",
						id: `key:${k.metadata.id}`,
						label: `Delete key ${displayLabel(k.metadata)}`,
						keyId: k.metadata.id,
					},
				]
			: [],
	);

	const deletedPolicyIds = new Set<string>();
	const policies = input.labelledPolicies.flatMap((p): RemovalWrite[] => {
		const id = p.metadata.id;
		if (!id) return [];
		const label = displayLabel(p.metadata);
		const others = input.accounts.filter(
			(a) => a.spec.policyId === id && a.metadata.id !== accountId,
		).length;
		if (others > 0) {
			kept.push({
				kind: "policy",
				id,
				label,
				reason: `used by ${plural(others, "account")}`,
				inUse: true,
			});
			return [];
		}
		if (input.keptIds.has(id)) {
			kept.push({
				kind: "policy",
				id,
				label,
				reason: "unticked",
				inUse: false,
			});
			return [];
		}
		deletedPolicyIds.add(id);
		return [
			{
				kind: "policy",
				id: `policy:${id}`,
				label: `Delete policy ${label}`,
				policyId: id,
			},
		];
	});

	const linking = [...input.policies, ...input.labelledPolicies].filter(
		(p) => !deletedPolicyIds.has(p.metadata.id ?? ""),
	);
	const pools = input.labelledPools.flatMap((pool): RemovalWrite[] => {
		const id = pool.metadata.id;
		if (!id) return [];
		const label = displayLabel(pool.metadata);
		const linker = linking.find((p) => (p.spec.poolIds ?? []).includes(id));
		if (linker) {
			kept.push({
				kind: "pool",
				id,
				label,
				reason: `linked by policy ${displayLabel(linker.metadata)}`,
				inUse: true,
			});
			return [];
		}
		if (input.keptIds.has(id)) {
			kept.push({ kind: "pool", id, label, reason: "unticked", inUse: false });
			return [];
		}
		return [
			{
				kind: "pool",
				id: `pool:${id}`,
				label: `Delete pool ${label}`,
				poolId: id,
			},
		];
	});

	return {
		deletes: [
			...keys,
			{
				kind: "serviceAccount",
				id: "service-account",
				label: `Delete service account ${input.serviceAccount.label}`,
				serviceAccountId: input.serviceAccount.id,
			},
			...policies,
			...pools,
		],
		kept,
	};
}
