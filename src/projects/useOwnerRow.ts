import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/api/auth";
import { projectsListQueryOptions } from "@/api/hooks/projects";
import { teamsListQueryOptions } from "@/api/hooks/teams";
import { usersListQueryOptions } from "@/api/hooks/users";
import type { components } from "@/api/types.gen";
import { displayLabel } from "@/lib/displayLabel";

/** A team, project, user or organization owner with the name its page is found by. */
export interface OwnerRow {
	kind: "team" | "project" | "user" | "organization";
	id: string;
	/** The slug, a user's username; undefined while the caller can't look it up. */
	name: string | undefined;
	/** The display name, a short id until it is known. */
	label: string;
	/** The owner is the signed-in user. */
	self: boolean;
}

/**
 * Resolves a row's `metadata.owner` to its name from the lists the caller may
 * read, without suspending. The system reads as the organization; undefined
 * for the other owner kinds (host, provider).
 */
export function useOwnerRow(
	owner: components["schemas"]["Owner"] | undefined,
): OwnerRow | undefined {
	const { userId, username } = useAuth();
	const kind = owner?.kind;
	const id = owner?.id ?? "";
	const self = kind === "user" && id === userId;
	const { data: teams } = useQuery({
		...teamsListQueryOptions,
		enabled: kind === "team" && id.length > 0,
	});
	const { data: projects } = useQuery({
		...projectsListQueryOptions,
		enabled: kind === "project" && id.length > 0,
	});
	const { data: users } = useQuery({
		...usersListQueryOptions,
		enabled: kind === "user" && id.length > 0 && !self,
	});
	if (kind === "organization" || kind === "system")
		return {
			kind: "organization",
			id: "",
			name: undefined,
			label: "Organization",
			self: false,
		};
	if (!id || (kind !== "team" && kind !== "project" && kind !== "user"))
		return undefined;
	const short = `${id.slice(0, 6)}…`;
	if (kind === "user") {
		const name = self ? username : users?.find((u) => u.id === id)?.username;
		return { kind, id, name, label: name ?? short, self };
	}
	const row = (
		kind === "team" ? (teams?.items ?? []) : (projects?.items ?? [])
	).find((r) => r.metadata.id === id);
	return {
		kind,
		id,
		name: row?.metadata.name,
		label: row ? displayLabel(row.metadata) : short,
		self: false,
	};
}
