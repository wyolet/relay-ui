import { Link } from "@tanstack/react-router";
import { AccountPolicyActions } from "@/account-policy/AccountPolicyActions";
import {
	type AccountRef,
	useAccountPolicy,
	usePolicyById,
} from "@/account-policy/useAccountPolicy";
import { ACCOUNT_KIND_LABELS } from "@/accounts/accountView";
import type { Account } from "@/api/hooks/accounts";
import type { Policy } from "@/api/types/policy";
import { displayLabel } from "@/lib/displayLabel";
import { DetailRow } from "@/shared/DetailCard";

export const UNBOUND = "None";

const MISSING = {
	pending: "…",
	error: "Accounts are not visible to you.",
	success: "No account found.",
} as const;

/** An account's name, linking to its page. */
export function AccountLink({
	account,
	className = "hover:underline",
}: {
	account: Account;
	className?: string;
}) {
	return (
		<Link
			to="/accounts/$name"
			params={{ name: account.metadata.name }}
			className={className}
		>
			{displayLabel(account.metadata)}
		</Link>
	);
}

/** The policy an account names: its name, or a short id when it isn't visible. */
export function AccountPolicyLink({
	policyId,
	policy,
	className = "hover:underline",
}: {
	policyId: string;
	policy: Policy | undefined;
	className?: string;
}) {
	return policy ? (
		<Link
			to="/policies/$name"
			params={{ name: policy.metadata.name }}
			className={className}
		>
			{displayLabel(policy.metadata)}
		</Link>
	) : (
		<code className="font-mono text-[11px]">{policyId.slice(0, 8)}…</code>
	);
}

/**
 * An account and the policy it names, as "Account" and "Policy" rows for a
 * detail card's <dl>. `attachFor` names the entity owning the account and adds
 * attach/change/detach actions.
 */
export function AccountPolicy({
	accountRef,
	attachFor,
}: {
	accountRef: AccountRef;
	attachFor?: string;
}) {
	const { status, account, policyId, policy } = useAccountPolicy(accountRef);

	if (status !== "success" || !account) {
		return (
			<DetailRow label="Account">
				<span className="text-muted-foreground">{MISSING[status]}</span>
			</DetailRow>
		);
	}

	return (
		<>
			<DetailRow label="Account">
				<span className="inline-flex items-baseline gap-2">
					<AccountLink account={account} />
					<span className="text-muted-foreground">
						{ACCOUNT_KIND_LABELS[account.spec.kind]}
						{account.spec.closed && " (closed)"}
					</span>
				</span>
			</DetailRow>
			<PolicyRow
				account={account}
				policyId={policyId}
				policy={policy}
				attachFor={attachFor}
			/>
		</>
	);
}

/** The "Policy" row of the account's own page, with attach/change/detach actions. */
export function AccountPolicyRow({ account }: { account: Account }) {
	const policyId = account.spec.policyId ?? undefined;
	const policy = usePolicyById(policyId);
	return (
		<PolicyRow
			account={account}
			policyId={policyId}
			policy={policy}
			attachFor={displayLabel(account.metadata)}
		/>
	);
}

function PolicyRow({
	account,
	policyId,
	policy,
	attachFor,
}: {
	account: Account;
	policyId: string | undefined;
	policy: Policy | undefined;
	attachFor: string | undefined;
}) {
	return (
		<DetailRow label="Policy">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span>
					{policyId ? (
						<AccountPolicyLink policyId={policyId} policy={policy} />
					) : (
						<span className="text-muted-foreground">{UNBOUND}</span>
					)}
				</span>
				{attachFor && (
					<AccountPolicyActions
						entityLabel={attachFor}
						account={account}
						policyLabel={
							policy ? displayLabel(policy.metadata) : (policyId ?? "")
						}
					/>
				)}
			</div>
		</DetailRow>
	);
}
