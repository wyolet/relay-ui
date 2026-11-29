import { useProjects } from "@/api/hooks/projects";
import { useServiceAccountsList } from "@/api/hooks/serviceAccounts";
import { useUsageOverviewWithDeltas } from "@/api/hooks/usage";
import { useWorkContext } from "@/hooks/useWorkContext";
import { AGENT_LABEL_SELECTOR } from "@/lib/agentLabel";
import type { ServiceAccountOwner } from "@/lib/serviceAccountScope";
import { agentRows, workspaceAgents } from "./agentRows";
import { BLOCK_ROWS } from "./blockRows";
import { spendText } from "./spendRank";
import { useDashboardWindow } from "./useDashboardWindow";

const AGENTS = { label: [AGENT_LABEL_SELECTOR] };

export interface AgentBlockRow {
	id: string;
	name: string;
	label: string;
	owner?: ServiceAccountOwner;
	enabled: boolean;
	spend: string;
}

/** The workspace's agents with the period's spend, top spenders first. */
export function useAgentsBlock(): {
	rows: AgentBlockRow[];
	more: number;
	period: string;
} {
	const { ref } = useWorkContext();
	const { win, filter, period } = useDashboardWindow();
	const { data: serviceAccounts } = useServiceAccountsList(AGENTS);
	const { data: projects } = useProjects();
	const { groups } = useUsageOverviewWithDeltas("principal_id", win, filter);

	const agentProjects = (projects.items ?? []).flatMap((p) =>
		p.metadata.id ? [{ id: p.metadata.id, teamId: p.spec.teamId }] : [],
	);
	const rows = agentRows(
		workspaceAgents(serviceAccounts.items ?? [], agentProjects, ref),
		groups,
	);
	return {
		rows: rows.slice(0, BLOCK_ROWS).map((r) => ({
			id: r.id,
			name: r.name,
			label: r.label,
			...(r.owner ? { owner: r.owner } : {}),
			enabled: r.enabled,
			spend: spendText(r.usage),
		})),
		more: Math.max(rows.length - BLOCK_ROWS, 0),
		period,
	};
}
