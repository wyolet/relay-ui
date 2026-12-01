import { useSuspenseQuery } from "@tanstack/react-query";
import { projectsListQueryOptions } from "@/api/hooks/projects";
import { teamsListQueryOptions } from "@/api/hooks/teams";
import { useUsageOverviewWithDeltas } from "@/api/hooks/usage";
import { useWorkContext } from "@/hooks/useWorkContext";
import { displayLabel } from "@/lib/displayLabel";
import { BLOCK_ROWS } from "./blockRows";
import { rankBySpend, spendText } from "./spendRank";
import { type TeamBlockItem, teamBlockScope } from "./teamRows";
import { useDashboardWindow } from "./useDashboardWindow";

export interface TeamBlockRow extends TeamBlockItem {
	spend: string;
}

export type TeamsBlockState =
	| { listed: false }
	| {
			listed: true;
			/** Teams in the organization, a team's projects in a team workspace. */
			of: "teams" | "projects";
			/** The team workspace's own team, for the link to it. */
			team?: { name: string; label: string };
			rows: TeamBlockRow[];
			more: number;
			period: string;
	  };

/** The organization's teams, or a team workspace's projects, by the period's spend. */
export function useTeamsBlock(): TeamsBlockState {
	const { ref } = useWorkContext();
	const { win, filter, period } = useDashboardWindow();
	const { data: teams } = useSuspenseQuery(teamsListQueryOptions);
	const { data: projects } = useSuspenseQuery(projectsListQueryOptions);
	const teamItems = teams.items ?? [];
	const scope = teamBlockScope(ref, teamItems, projects.items ?? []);
	const { groups } = useUsageOverviewWithDeltas(
		scope?.groupBy ?? "team_id",
		win,
		filter,
	);
	if (!scope) return { listed: false };

	const rows = rankBySpend(scope.items, groups);
	const team = teamItems.find((t) => t.metadata.id === ref.id);
	return {
		listed: true,
		of: scope.groupBy === "team_id" ? "teams" : "projects",
		...(team
			? {
					team: {
						name: team.metadata.name,
						label: displayLabel(team.metadata),
					},
				}
			: {}),
		rows: rows
			.slice(0, BLOCK_ROWS)
			.map((r) => ({ ...r, spend: spendText(r.usage) })),
		more: Math.max(rows.length - BLOCK_ROWS, 0),
		period,
	};
}
