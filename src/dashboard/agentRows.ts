import type { ServiceAccount } from "@/api/types/serviceAccount";
import { displayLabel } from "@/lib/displayLabel";
import {
	type ServiceAccountOwner,
	serviceAccountOwner,
	serviceAccountScope,
} from "@/lib/serviceAccountScope";
import type { WorkContextRef } from "@/lib/workContext";
import { rankBySpend, type SpendUsage } from "./spendRank";

export interface AgentProject {
	id: string;
	teamId: string;
}

export interface AgentRow {
	id: string;
	name: string;
	label: string;
	owner?: ServiceAccountOwner;
	enabled: boolean;
	/** The period's usage; absent when the agent sent nothing. */
	usage?: SpendUsage;
}

/**
 * The service accounts a workspace holds: all for the organization, a team's
 * own and its projects', one project's, and the caller's own in Personal.
 */
export function workspaceAgents(
	serviceAccounts: readonly ServiceAccount[],
	projects: readonly AgentProject[],
	workspace: WorkContextRef,
): ServiceAccount[] {
	if (workspace.kind === "organization") return [...serviceAccounts];
	const teamProjects = new Set(
		projects.filter((p) => p.teamId === workspace.id).map((p) => p.id),
	);
	return serviceAccounts.filter((sa) => {
		const scope = serviceAccountScope(sa);
		if (!scope) return false;
		if (workspace.kind === "team" && scope.kind === "project") {
			return teamProjects.has(scope.id);
		}
		return scope.kind === workspace.kind && scope.id === workspace.id;
	});
}

/** Agents with their period usage, by spend, then requests, then name. */
export function agentRows(
	serviceAccounts: readonly ServiceAccount[],
	usageByPrincipal: readonly SpendUsage[],
): AgentRow[] {
	return rankBySpend(
		serviceAccounts.flatMap((sa): AgentRow[] => {
			const id = sa.metadata.id;
			if (!id) return [];
			const owner = serviceAccountOwner(sa);
			return [
				{
					id,
					name: sa.metadata.name,
					label: displayLabel(sa.metadata),
					...(owner ? { owner } : {}),
					enabled: sa.spec.enabled ?? true,
				},
			];
		}),
		usageByPrincipal,
	);
}
