import { useQuery } from "@tanstack/react-query";
import {
	type AccountOwnerRef,
	ownAccount,
} from "@/account-policy/accountLookup";
import { accountListQueryOptions } from "@/api/hooks/accounts";
import { policiesListQueryOptions } from "@/api/hooks/policies";

/** An account by id (a key's lane), or the own account of a team, project or service account. */
export type AccountRef = { accountId: string } | { ownerOf: AccountOwnerRef };

/** A policy by id from the visible list; undefined while loading or when hidden. */
export function usePolicyById(policyId: string | undefined) {
	const policies = useQuery(policiesListQueryOptions);
	return policyId
		? (policies.data?.items ?? []).find((p) => p.metadata.id === policyId)
		: undefined;
}

/** The account a ref names and the policy it names. */
export function useAccountPolicy(ref: AccountRef) {
	const accounts = useQuery({ ...accountListQueryOptions, retry: false });
	const items = accounts.data?.items ?? [];
	const account =
		"accountId" in ref
			? items.find((a) => a.metadata.id === ref.accountId)
			: ownAccount(items, ref.ownerOf);
	const policyId = account?.spec.policyId ?? undefined;
	const policy = usePolicyById(policyId);
	return { status: accounts.status, account, policyId, policy };
}
