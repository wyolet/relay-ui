import { useKeysForPrincipals } from "@/api/hooks/keys";
import { useServiceAccountsInProject } from "@/api/hooks/serviceAccounts";
import type { Project } from "@/api/types/project";
import { useOwnerRow } from "@/projects/useOwnerRow";
import { useScopeMembers } from "@/role-bindings/useScopeMembers";
import { serviceAccountRailRows } from "@/service-accounts/serviceAccountRailRows";

/** What the project's rail shows: its team, its members with their team's, and its service accounts. */
export function useProjectRail(project: Project) {
	const id = project.metadata.id ?? "";
	const owner = useOwnerRow(
		project.metadata.owner ?? { kind: "team", id: project.spec.teamId },
	);
	const members = useScopeMembers({ kind: "project", id });
	const sas = useServiceAccountsInProject(id);
	const saItems = sas.data?.items ?? [];
	const keys = useKeysForPrincipals(
		saItems.flatMap((sa) => (sa.metadata.id ? [sa.metadata.id] : [])),
	);
	return {
		owner,
		members,
		serviceAccounts:
			sas.data && (saItems.length === 0 || keys.data)
				? serviceAccountRailRows(saItems, keys.data?.items ?? [])
				: undefined,
	};
}
