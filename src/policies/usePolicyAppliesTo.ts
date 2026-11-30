import { useQuery } from "@tanstack/react-query";
import { ACCOUNT_KIND_LABELS } from "@/accounts/accountView";
import {
	accountListQueryOptions,
	useAccountsUsingPolicy,
} from "@/api/hooks/accounts";
import { displayLabel } from "@/lib/displayLabel";
import type { LinkChoice } from "@/policies/usePolicyLinkChoices";

/** The accounts that name the policy, as link rows; undefined while loading. */
export function usePolicyAppliesTo(
	policyId: string | undefined,
): LinkChoice[] | undefined {
	const accounts = useAccountsUsingPolicy(policyId);
	if (!policyId || !accounts.data) return undefined;
	return (accounts.data.items ?? []).map((account) => ({
		id: account.metadata.id ?? account.metadata.name,
		name: account.metadata.name,
		label: displayLabel(account.metadata),
		meta: [`${ACCOUNT_KIND_LABELS[account.spec.kind]} account`],
	}));
}

/** How many visible accounts name each policy, by policy id; undefined while loading. */
export function usePolicyAppliesToCounts(): Map<string, number> | undefined {
	const accounts = useQuery({ ...accountListQueryOptions, retry: false });
	if (!accounts.data) return undefined;
	const counts = new Map<string, number>();
	for (const a of accounts.data.items ?? []) {
		const id = a.spec.policyId;
		if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	return counts;
}
