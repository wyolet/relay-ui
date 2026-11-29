import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import {
	hostKeyHealthQueryOptions,
	hostKeysListQueryOptions,
} from "@/api/hooks/hostkeys";
import { hostsListQueryOptions } from "@/api/hooks/hosts";
import { useUsageOverviewWithDeltas } from "@/api/hooks/usage";
import { useOwnerFilter } from "@/hooks/useOwnerFilter";
import { keyHealthView } from "@/host-keys/keyHealth";
import { displayLabel } from "@/lib/displayLabel";
import { BLOCK_ROWS } from "./blockRows";
import { type CredentialStatus, credentialHostRows } from "./credentialRows";
import { spendText } from "./spendRank";
import { useDashboardWindow } from "./useDashboardWindow";

export interface CredentialBlockRow {
	id: string;
	name: string;
	label: string;
	status: CredentialStatus;
	spend: string;
}

/**
 * The workspace's credentials by provider host: each host's breaker health in
 * one phrase and the period's spend through it. The health calls are the
 * ones Needs attention already makes, so they come from its cache.
 */
export function useCredentialsBlock(): {
	rows: CredentialBlockRow[];
	more: number;
	credentials: number;
	period: string;
} {
	const { win, filter, period } = useDashboardWindow();
	const { data: list } = useSuspenseQuery(hostKeysListQueryOptions);
	const { data: hosts } = useSuspenseQuery(hostsListQueryOptions);
	const { groups } = useUsageOverviewWithDeltas("host_id", win, filter);
	const owned = useOwnerFilter(list.items ?? []).visible;
	const keys = owned.flatMap((k) =>
		k.metadata.id ? [{ id: k.metadata.id, hk: k }] : [],
	);
	const health = useQueries({
		queries: keys.map((k) => hostKeyHealthQueryOptions(k.id)),
	});

	const rows = credentialHostRows(
		keys.map(({ hk }, i) => ({
			hostId: hk.spec.hostId,
			enabled: hk.spec.enabled ?? true,
			health: keyHealthView(health[i]?.data, health[i]?.isError ?? false),
		})),
		(hosts.items ?? []).flatMap((h) =>
			h.metadata.id
				? [
						{
							id: h.metadata.id,
							name: h.metadata.name,
							label: displayLabel(h.metadata),
						},
					]
				: [],
		),
		groups,
	);
	return {
		rows: rows.slice(0, BLOCK_ROWS).map((r) => ({
			id: r.id,
			name: r.name,
			label: r.label,
			status: r.status,
			spend: spendText(r.usage),
		})),
		more: Math.max(rows.length - BLOCK_ROWS, 0),
		credentials: keys.length,
		period,
	};
}
