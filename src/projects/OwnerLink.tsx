import { Link } from "@tanstack/react-router";
import { Boxes, UserRound, Users } from "lucide-react";
import type { components } from "@/api/types.gen";
import { useOwnerRow } from "@/projects/useOwnerRow";

const CHIP =
	"inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border hover:text-foreground transition-colors";

const ICON = { team: Users, project: Boxes, user: UserRound } as const;

/**
 * Links a row's `metadata.owner` to the team or project that owns it.
 * Renders nothing for the other owner kinds (system, host, provider, and user
 * unless `showUser`) — callers drop it into any row and only tenancy owners
 * show up. A user owner reads "Personal" for the caller. The lists it resolves
 * names from are queried non-suspending, so a route that never loaded them
 * still renders (a short id shows until they arrive).
 */
export function OwnerLink({
	owner,
	showUser = false,
}: {
	owner: components["schemas"]["Owner"] | undefined;
	/** Also show a user owner, for kinds a user may own beside teams and projects. */
	showUser?: boolean;
}) {
	const row = useOwnerRow(owner);
	if (!row || row.kind === "organization" || (row.kind === "user" && !showUser))
		return null;
	const Icon = ICON[row.kind];
	const content = (
		<>
			<Icon className="w-3 h-3" aria-hidden />
			{row.self ? "Personal" : row.label}
		</>
	);
	if (row.name === undefined || row.self) {
		return (
			<span className={CHIP} title={`${row.kind} ${row.id}`}>
				{content}
			</span>
		);
	}
	switch (row.kind) {
		case "team":
			return (
				<Link to="/teams/$name" params={{ name: row.name }} className={CHIP}>
					{content}
				</Link>
			);
		case "project":
			return (
				<Link to="/projects/$name" params={{ name: row.name }} className={CHIP}>
					{content}
				</Link>
			);
		case "user":
			return (
				<Link to="/users/$id" params={{ id: row.id }} className={CHIP}>
					{content}
				</Link>
			);
	}
}
