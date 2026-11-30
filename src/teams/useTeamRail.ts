import { useKeysForPrincipals } from "@/api/hooks/keys";
import { useProjectsInTeam } from "@/api/hooks/projects";
import { useServiceAccountsOwnedBy } from "@/api/hooks/serviceAccounts";
import type { Team } from "@/api/types/team";
import { displayLabel } from "@/lib/displayLabel";
import { useOwnerRow } from "@/projects/useOwnerRow";
import { useScopeMembers } from "@/role-bindings/useScopeMembers";
import { serviceAccountRailRows } from "@/service-accounts/serviceAccountRailRows";
import type { RailRow } from "@/shared/RailRows";

/** What the team's rail shows: its owner, members, projects, and the service accounts it owns directly. */
export function useTeamRail(team: Team) {
	const id = team.metadata.id ?? "";
	const owner = useOwnerRow(team.metadata.owner ?? { kind: "organization" });
	const members = useScopeMembers({ kind: "team", id });
	const projects = useProjectsInTeam(id);
	const sas = useServiceAccountsOwnedBy(id);
	const saItems = sas.data?.items ?? [];
	const keys = useKeysForPrincipals(
		saItems.flatMap((sa) => (sa.metadata.id ? [sa.metadata.id] : [])),
	);
	return {
		owner,
		members,
		projects: projects.data?.items?.map(
			(p): RailRow => ({
				id: p.metadata.id ?? p.metadata.name,
				name: p.metadata.name,
				label: displayLabel(p.metadata),
				line: p.spec.enabled === false ? "Disabled" : "Enabled",
			}),
		),
		serviceAccounts:
			sas.data && (saItems.length === 0 || keys.data)
				? serviceAccountRailRows(saItems, keys.data?.items ?? [])
				: undefined,
	};
}
