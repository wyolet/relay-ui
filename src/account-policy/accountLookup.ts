import type { Account, AccountsListParams } from "@/api/hooks/accounts";
import type { Policy } from "@/api/types/policy";
import type { components } from "@/api/types.gen";
import { displayLabel } from "@/lib/displayLabel";

export type AccountHolder = components["schemas"]["AccountHolder"];

/** The open accounts a user or service account acts in. */
export function heldAccounts(
	accounts: readonly Account[],
	holder: AccountHolder,
): Account[] {
	return accounts.filter(
		(a) =>
			a.spec.holder?.kind === holder.kind &&
			a.spec.holder.id === holder.id &&
			!a.spec.closed,
	);
}

/** Accounts a key of this principal may run in: those it holds, and for a user the provider accounts that user owns. */
export function laneAccounts(
	accounts: readonly Account[],
	holder: AccountHolder,
): Account[] {
	const owned =
		holder.kind === "user"
			? accounts.filter(
					(a) =>
						a.spec.kind === "provider" &&
						a.metadata.owner?.kind === "user" &&
						a.metadata.owner.id === holder.id &&
						!a.spec.closed,
				)
			: [];
	return [...heldAccounts(accounts, holder), ...owned];
}

/** The lane a key runs in when it names none: the service account's account, or the user's personal one. */
export function defaultLane(
	accounts: readonly Account[],
	holder: AccountHolder,
): Account | undefined {
	const kind = holder.kind === "serviceaccount" ? "service" : "personal";
	return heldAccounts(accounts, holder).find((a) => a.spec.kind === kind);
}

/** A team, project or service account, the rows that have an account of their own. */
export interface AccountOwnerRef {
	kind: "team" | "project" | "serviceaccount";
	id: string;
}

/** The account list filter that holds the row's own account. */
export function ownAccountParams(of: AccountOwnerRef): AccountsListParams {
	return of.kind === "serviceaccount"
		? { kind: ["service"], holder_id: [of.id] }
		: { kind: [of.kind] };
}

/** A team's or project's own account by kind and owner; a service account's by holder. */
export function ownAccount(
	accounts: readonly Account[],
	of: AccountOwnerRef,
): Account | undefined {
	if (of.kind === "serviceaccount") {
		return accounts.find(
			(a) =>
				a.spec.kind === "service" &&
				a.spec.holder?.kind === "serviceaccount" &&
				a.spec.holder.id === of.id,
		);
	}
	return accounts.find(
		(a) =>
			a.spec.kind === of.kind &&
			a.metadata.owner?.kind === of.kind &&
			a.metadata.owner.id === of.id,
	);
}

/** An account's policy choices: those its scope may use, plus the one it names so a change keeps it. */
export interface PolicyOption {
	value: string;
	label: string;
	/** Host tier presets model a provider's limits; they list after the operator's own policies. */
	tierPreset: boolean;
}

export function accountPolicyOptions(
	usable: readonly Policy[],
	all: readonly Policy[],
	selectedId: string,
): PolicyOption[] {
	const usableIds = new Set(usable.map((p) => p.metadata.id));
	const options = [
		...usable,
		...all.filter(
			(p) => !usableIds.has(p.metadata.id) && p.metadata.id === selectedId,
		),
	].map((p) => ({
		value: p.metadata.id ?? "",
		label: displayLabel(p.metadata),
		tierPreset: p.metadata.owner?.kind === "host",
	}));
	return [
		...options.filter((o) => !o.tierPreset),
		...options.filter((o) => o.tierPreset),
	];
}
