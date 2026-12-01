import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { projectsListQueryOptions } from "@/api/hooks/projects";
import { serviceAccountsListQuery } from "@/api/hooks/serviceAccounts";
import { teamsListQueryOptions } from "@/api/hooks/teams";
import { AGENT_LABEL_SELECTOR } from "@/lib/agentLabel";
import { displayLabel } from "@/lib/displayLabel";
import type { OwnerOption } from "@/lib/ownerScopes";
import type { ShortcutTargetKind } from "@/shortcuts/registry";

interface Row {
	metadata: { id?: string; name: string; displayName?: string };
}

function options(
	kind: ShortcutTargetKind,
	rows: readonly Row[] | null | undefined,
): OwnerOption[] {
	return (rows ?? [])
		.flatMap((r) =>
			r.metadata.id
				? [{ value: r.metadata.id, kind, label: displayLabel(r.metadata) }]
				: [],
		)
		.sort((a, b) => a.label.localeCompare(b.label));
}

const NOUN: Record<ShortcutTargetKind, string> = {
	team: "team",
	project: "project",
	serviceaccount: "agent",
};

/** The team, project or agent a shortcut form is for, picked before the form opens. */
export function useTargetPick(initialKind: ShortcutTargetKind | undefined) {
	const [kind, setKind] = useState<ShortcutTargetKind>(initialKind ?? "team");
	const [id, setId] = useState("");
	const [error, setError] = useState<string>();
	const { data: teams } = useSuspenseQuery(teamsListQueryOptions);
	const { data: projects } = useSuspenseQuery(projectsListQueryOptions);
	const { data: agents } = useSuspenseQuery(
		serviceAccountsListQuery({ label: [AGENT_LABEL_SELECTOR] }),
	);
	const byKind: Record<ShortcutTargetKind, OwnerOption[]> = {
		team: options("team", teams.items),
		project: options("project", projects.items),
		serviceaccount: options("serviceaccount", agents.items),
	};

	return {
		kind,
		id,
		error,
		noun: NOUN[kind],
		options: byKind[kind],
		/** Why a kind can't be picked: it has no rows yet. */
		unavailable: (k: ShortcutTargetKind) =>
			byKind[k].length === 0 ? `No ${NOUN[k]}s yet.` : undefined,
		pickKind: (next: ShortcutTargetKind) => {
			setKind(next);
			setId("");
			setError(undefined);
		},
		pickId: (next: string) => {
			setId(next);
			setError(undefined);
		},
		/** Hands the pick on, or says what is missing. */
		submit: (onPick: (kind: ShortcutTargetKind, id: string) => void) => {
			if (id) onPick(kind, id);
			else setError(`Pick a ${NOUN[kind]}.`);
		},
	};
}
