import { displayLabel } from "@/lib/displayLabel";
import type { WorkContextRef } from "@/lib/workContext";

interface ScopeRow {
	metadata: { id?: string; name: string; displayName?: string };
}

export interface TeamBlockTeam extends ScopeRow {}

export interface TeamBlockProject extends ScopeRow {
	spec: { teamId: string };
}

export interface TeamBlockItem {
	kind: "team" | "project";
	id: string;
	/** Slug, for the link to its page. */
	name: string;
	label: string;
	/** A team's project count; unset for projects. */
	projects?: number;
}

/** What the block lists in a workspace: teams by usage `team_id`, or one team's projects by `project_id`. */
export interface TeamBlockScope {
	groupBy: "team_id" | "project_id";
	items: TeamBlockItem[];
}

function item(kind: TeamBlockItem["kind"], row: ScopeRow) {
	const id = row.metadata.id;
	return id
		? [{ kind, id, name: row.metadata.name, label: displayLabel(row.metadata) }]
		: [];
}

/** The organization's teams, or a team workspace's projects; a project or Personal workspace has none to list. */
export function teamBlockScope(
	workspace: WorkContextRef,
	teams: readonly TeamBlockTeam[],
	projects: readonly TeamBlockProject[],
): TeamBlockScope | null {
	if (workspace.kind === "organization") {
		return {
			groupBy: "team_id",
			items: teams.flatMap((t) =>
				item("team", t).map((i) => ({
					...i,
					projects: projects.filter((p) => p.spec.teamId === i.id).length,
				})),
			),
		};
	}
	if (workspace.kind === "team") {
		return {
			groupBy: "project_id",
			items: projects
				.filter((p) => p.spec.teamId === workspace.id)
				.flatMap((p) => item("project", p)),
		};
	}
	return null;
}
