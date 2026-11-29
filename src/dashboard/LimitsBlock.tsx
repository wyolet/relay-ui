import { Link } from "@tanstack/react-router";
import { Gauge } from "lucide-react";
import { feature } from "@/api/runtimeConfig";
import { SHORTCUT_FLAGS } from "@/lib/shortcutFlags";
import { OwnerLink } from "@/projects/OwnerLink";
import { BLOCK_ACTION, Block } from "./Block";
import type { LimitRow } from "./limitRows";
import { useLimitsBlock } from "./useLimitsBlock";

function RowName({ row }: { row: LimitRow }) {
	const className = "truncate hover:underline";
	return row.kind === "budget" ? (
		<Link
			to="/policies/budgets/$name"
			params={{ name: row.name }}
			className={className}
			title={row.label}
		>
			{row.label}
		</Link>
	) : (
		<Link
			to="/policies/rate-limits/$name"
			params={{ name: row.name }}
			className={className}
			title={row.label}
		>
			{row.label}
		</Link>
	);
}

/** Spend caps and rate limits with what each caps, with Add a limit. */
export function LimitsBlock() {
	const { rows, more, counts } = useLimitsBlock();
	return (
		<Block
			title="Limits"
			meta={counts}
			action={
				feature(SHORTCUT_FLAGS.limit) && (
					<Link
						to="/limits/add"
						search={{ pick: true }}
						className={BLOCK_ACTION}
					>
						<Gauge data-icon="inline-start" className="size-3.5" />
						Add a limit
					</Link>
				)
			}
			empty="No spend caps or rate limits in this workspace. Add a limit puts one on a team, project or agent."
			lines={rows.map((r) => ({
				id: r.id,
				name: <RowName row={r} />,
				detail: <OwnerLink owner={r.owner} showUser />,
				value: r.cap,
			}))}
			foot={
				<Link
					to="/policies"
					search={{
						tab: rows[0]?.kind === "rateLimit" ? "ratelimits" : "budgets",
					}}
					className="hover:text-foreground"
				>
					{more > 0 ? `${more} more in Policies →` : "Open Policies →"}
				</Link>
			}
		/>
	);
}
