import type { KeyHealthTone, KeyHealthView } from "@/host-keys/keyHealth";
import { rankBySpend, type SpendUsage } from "./spendRank";

/** One credential as the block counts it. */
export interface CredentialKey {
	hostId: string;
	enabled: boolean;
	health: KeyHealthView;
}

export interface CredentialHostInfo {
	id: string;
	/** Slug, for the link to the host's page. */
	name: string;
	label: string;
}

/** The host's credentials as one phrase, toned by the worst of them. */
export interface CredentialStatus {
	text: string;
	tone: KeyHealthTone;
}

export interface CredentialHostRow extends CredentialHostInfo {
	status: CredentialStatus;
	usage?: SpendUsage;
}

const TONE_RANK: Record<KeyHealthTone, number> = {
	alert: 3,
	warn: 2,
	muted: 1,
	ok: 0,
};

/** "2 healthy", "1 failing", "Checking"; disabled credentials count for nothing. */
export function credentialStatus(
	keys: readonly Pick<CredentialKey, "enabled" | "health">[],
): CredentialStatus {
	const views = keys.filter((k) => k.enabled).map((k) => k.health);
	const [worst] = [...views].sort(
		(a, b) => TONE_RANK[b.tone] - TONE_RANK[a.tone],
	);
	if (!worst) return { text: "Off", tone: "muted" };
	if (worst.tone === "muted") return { text: worst.label, tone: "muted" };
	const count = views.filter((v) => v.label === worst.label).length;
	return { text: `${count} ${worst.label.toLowerCase()}`, tone: worst.tone };
}

/** The hosts that hold a credential, each with its status and period usage, by spend. */
export function credentialHostRows(
	keys: readonly CredentialKey[],
	hosts: readonly CredentialHostInfo[],
	usageByHost: readonly SpendUsage[],
): CredentialHostRow[] {
	const byHost = new Map<string, CredentialKey[]>();
	for (const k of keys)
		byHost.set(k.hostId, [...(byHost.get(k.hostId) ?? []), k]);
	const rows = hosts.flatMap((host): Omit<CredentialHostRow, "usage">[] => {
		const held = byHost.get(host.id);
		return held ? [{ ...host, status: credentialStatus(held) }] : [];
	});
	return rankBySpend(rows, usageByHost);
}
