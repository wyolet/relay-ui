import { Link } from "@tanstack/react-router";
import { SlidersHorizontal } from "lucide-react";
import { feature } from "@/api/runtimeConfig";
import { SHORTCUT_FLAGS } from "@/lib/shortcutFlags";
import { BLOCK_ACTION, Block } from "./Block";
import type { TeamBlockRow } from "./useTeamsBlock";
import { useTeamsBlock } from "./useTeamsBlock";

function RowName({ row }: { row: TeamBlockRow }) {
	const className = "truncate hover:underline";
	return row.kind === "team" ? (
		<Link
			to="/teams/$name"
			params={{ name: row.name }}
			className={className}
			title={row.label}
		>
			{row.label}
		</Link>
	) : (
		<Link
			to="/projects/$name"
			params={{ name: row.name }}
			className={className}
			title={row.label}
		>
			{row.label}
		</Link>
	);
}

function projectCount(n: number | undefined): string | undefined {
	if (n === undefined) return undefined;
	return n === 1 ? "1 project" : `${n} projects`;
}

/** Teams, or a team's projects, by the period's spend, with Set access. */
export function TeamsBlock() {
	const state = useTeamsBlock();
	if (!state.listed) return null;
	const { of, team, rows, more, period } = state;
	return (
		<Block
			title={of === "teams" ? "Teams" : "Projects"}
			meta={`${period}, by spend`}
			action={
				feature(SHORTCUT_FLAGS.access) && (
					<Link
						to="/access/set"
						search={{ pick: true }}
						className={BLOCK_ACTION}
					>
						<SlidersHorizontal data-icon="inline-start" className="size-3.5" />
						Set access
					</Link>
				)
			}
			empty={
				of === "teams"
					? "No teams yet. Teams hold projects, members and what they may use."
					: "This team has no projects yet."
			}
			lines={rows.map((r) => ({
				id: r.id,
				name: <RowName row={r} />,
				detail: projectCount(r.projects),
				value: r.spend,
			}))}
			foot={
				team ? (
					<Link
						to="/teams/$name"
						params={{ name: team.name }}
						className="hover:text-foreground"
					>
						Open {team.label} →
					</Link>
				) : (
					<Link to="/teams" className="hover:text-foreground">
						{more > 0 ? `${more} more in Teams →` : "Open Teams →"}
					</Link>
				)
			}
		/>
	);
}
