import { useQuery } from "@tanstack/react-query";
import { projectsListQueryOptions } from "@/api/hooks/projects";
import { useRoleBindingsAtScope } from "@/api/hooks/roleBindings";
import { rolesListQueryOptions } from "@/api/hooks/roles";
import { teamsListQueryOptions } from "@/api/hooks/teams";
import { displayLabel } from "@/lib/displayLabel";
import {
	type ScopeGrants,
	type ScopeMember,
	scopeMembers,
} from "@/role-bindings/scopeMembers";
import { useSubjectDirectory } from "@/role-bindings/useSubjectDirectory";

/**
 * Who holds a role at a team's or project's scope, each with their roles
 * there; a project's members include its team's, whose roles reach down.
 * Empty while it loads or without a scope.
 */
export function useScopeMembers(
	scope: { kind: "team" | "project"; id: string } | undefined,
): ScopeMember[] {
	const isProject = scope?.kind === "project";
	const projects = useQuery({
		...projectsListQueryOptions,
		enabled: isProject,
	});
	const teamId = isProject
		? (projects.data?.items?.find((p) => p.metadata.id === scope.id)?.spec
				.teamId ?? "")
		: "";
	const teams = useQuery({ ...teamsListQueryOptions, enabled: teamId !== "" });
	const own = useRoleBindingsAtScope(scope?.kind ?? "team", scope?.id ?? "");
	const fromTeam = useRoleBindingsAtScope("team", teamId);
	const roles = useQuery({ ...rolesListQueryOptions, retry: false });
	const directory = useSubjectDirectory();
	if (!scope) return [];
	const team = teams.data?.items?.find((t) => t.metadata.id === teamId);
	const grants: ScopeGrants[] = [{ bindings: own.data?.items ?? [] }];
	if (teamId)
		grants.push({
			bindings: fromTeam.data?.items ?? [],
			via: team ? displayLabel(team.metadata) : "its team",
		});
	const roleLabels = new Map(
		(roles.data?.items ?? []).map((r) => [
			r.metadata.id ?? "",
			displayLabel(r.metadata),
		]),
	);
	return scopeMembers(grants, roleLabels, directory);
}
