import { useQuery } from "@tanstack/react-query";
import { accountListQueryOptions } from "@/api/hooks/accounts";
import { budgetListQueryOptions } from "@/api/hooks/budgets";
import { groupsListQueryOptions } from "@/api/hooks/groups";
import { hostKeysListQueryOptions } from "@/api/hooks/hostkeys";
import { keysListQueryOptions } from "@/api/hooks/keys";
import { policiesListQueryOptions } from "@/api/hooks/policies";
import { poolListQueryOptions } from "@/api/hooks/pools";
import { projectsListQueryOptions } from "@/api/hooks/projects";
import { rateLimitsListQueryOptions } from "@/api/hooks/ratelimits";
import { serviceAccountsListQueryOptions } from "@/api/hooks/serviceAccounts";
import { teamsListQueryOptions } from "@/api/hooks/teams";
import { displayLabel, type MetadataLike } from "@/lib/displayLabel";
import type { ReferringKind } from "./referringKinds";

type Listed = {
	items?: readonly { metadata: MetadataLike & { id?: string } }[] | null;
};

/**
 * The display names of the rows a list of referring kinds holds, by
 * "kind:id". Only the kinds present are read; a list the caller can't read
 * leaves its rows on their slugs.
 */
export function useReferringLabels(
	kinds: readonly ReferringKind[],
): ReadonlyMap<string, string> {
	const has = (kind: string) =>
		kinds.some((k) => k.kind === kind && k.rows.length > 0);
	const read = (kind: string) => ({ enabled: has(kind), retry: false });
	const lists: [string, Listed | undefined][] = [
		["key", useQuery({ ...keysListQueryOptions, ...read("key") }).data],
		[
			"service-account",
			useQuery({
				...serviceAccountsListQueryOptions,
				...read("service-account"),
			}).data,
		],
		[
			"policy",
			useQuery({ ...policiesListQueryOptions, ...read("policy") }).data,
		],
		["pool", useQuery({ ...poolListQueryOptions, ...read("pool") }).data],
		[
			"account",
			useQuery({ ...accountListQueryOptions, ...read("account") }).data,
		],
		[
			"host-key",
			useQuery({ ...hostKeysListQueryOptions, ...read("host-key") }).data,
		],
		["budget", useQuery({ ...budgetListQueryOptions, ...read("budget") }).data],
		[
			"rate-limit",
			useQuery({ ...rateLimitsListQueryOptions, ...read("rate-limit") }).data,
		],
		["team", useQuery({ ...teamsListQueryOptions, ...read("team") }).data],
		[
			"project",
			useQuery({ ...projectsListQueryOptions, ...read("project") }).data,
		],
		["group", useQuery({ ...groupsListQueryOptions, ...read("group") }).data],
	];
	const labels = new Map<string, string>();
	for (const [kind, list] of lists)
		for (const row of list?.items ?? [])
			if (row.metadata.id)
				labels.set(`${kind}:${row.metadata.id}`, displayLabel(row.metadata));
	return labels;
}
