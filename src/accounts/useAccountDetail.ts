import { useQuery } from "@tanstack/react-query";
import {
	canDeleteAccount,
	hostLabel,
	PROVIDER_KIND,
	sharedByName,
} from "@/accounts/accountView";
import { useAccountEffectiveLimits } from "@/accounts/useEffectiveLimits";
import { useHolderResolver } from "@/accounts/useHolderResolver";
import {
	accountDetailQueryOptions,
	accountReferencesQueryOptions,
	useAccount,
	useDeleteAccount,
} from "@/api/hooks/accounts";
import { useHosts } from "@/api/hooks/hosts";
import { policiesListQueryOptions } from "@/api/hooks/policies";
import { usePolicyBindings } from "@/api/hooks/policyBindings";
import { displayLabel } from "@/lib/displayLabel";
import { useConfirmedDelete } from "@/shared/useConfirmedDelete";

export function useAccountDetail({
	name,
	onDeleted,
}: {
	name: string;
	onDeleted: () => void;
}) {
	const { data: account } = useAccount(name);
	const { data: hostsData } = useHosts();
	const { data: bindingsData } = usePolicyBindings();
	const { data: policiesData } = useQuery(policiesListQueryOptions);
	const limits = useAccountEffectiveLimits(name, account.spec.kind);
	const toHolder = useHolderResolver();
	const del = useConfirmedDelete(useDeleteAccount(), {
		references: accountReferencesQueryOptions,
		noun: "account",
		onDeleted,
	});

	const { spec, metadata } = account;
	const accountId = metadata.id ?? "";
	const hostId = spec.hostId ?? "";
	const host = (hostsData.items ?? []).find((h) => h.metadata.id === hostId);
	const binding = (bindingsData?.items ?? []).find((b) =>
		(b.spec.accountIds ?? []).includes(accountId),
	);
	const policy = binding
		? (policiesData?.items ?? []).find(
				(p) => p.metadata.id === binding.spec.policyId,
			)
		: undefined;
	const owner = metadata.owner;
	const sourceId = spec.sourceAccountId ?? "";
	// The receiver may not see the real account; then the source shows unlinked.
	const { data: sourceAccount } = useQuery({
		...accountDetailQueryOptions(sourceId),
		enabled: sourceId !== "",
		retry: false,
	});

	function requestDelete() {
		del.request({
			id: accountId,
			name: metadata.name,
			label: displayLabel(metadata),
		});
	}

	return {
		account,
		isProvider: spec.kind === PROVIDER_KIND,
		holder: spec.holder ? toHolder(spec.holder) : undefined,
		ownerUser:
			owner?.kind === "user" && owner.id
				? toHolder({ kind: "user", id: owner.id })
				: undefined,
		ownerIsOrganization: owner === undefined || owner.kind === "organization",
		binding: binding && {
			name: binding.metadata.name,
			label: displayLabel(binding.metadata),
			enabled: binding.spec.enabled ?? true,
			policy: policy && {
				name: policy.metadata.name,
				label: displayLabel(policy.metadata),
			},
		},
		limits,
		sharedBy: sharedByName(account),
		source: sourceAccount && {
			name: sourceAccount.metadata.name,
			label: displayLabel(sourceAccount.metadata),
		},
		host,
		hostLabel: hostLabel(host, hostId),
		deletable: canDeleteAccount(spec),
		del,
		requestDelete,
	};
}
