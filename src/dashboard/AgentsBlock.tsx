import { Link } from "@tanstack/react-router";
import { Bot } from "lucide-react";
import { OwnerLink } from "@/projects/OwnerLink";
import { BLOCK_ACTION, Block } from "./Block";
import { useAgentsBlock } from "./useAgentsBlock";

/** The workspace's agents by the period's spend, with Add agent. */
export function AgentsBlock() {
	const { rows, more, period } = useAgentsBlock();
	return (
		<Block
			title="Agents"
			meta={`${period}, by spend`}
			action={
				<Link to="/service-accounts/add-agent" className={BLOCK_ACTION}>
					<Bot data-icon="inline-start" className="size-3.5" />
					Add agent
				</Link>
			}
			empty="No agents in this workspace. Add agent makes a service account with what it may use and a key of its own."
			lines={rows.map((r) => ({
				id: r.id,
				name: (
					<span className="flex min-w-0 items-baseline gap-2">
						<Link
							to="/service-accounts/$name"
							params={{ name: r.name }}
							className="truncate hover:underline"
							title={r.label}
						>
							{r.label}
						</Link>
						{!r.enabled && (
							<span className="shrink-0 text-meta text-ink-3">Off</span>
						)}
					</span>
				),
				detail: <OwnerLink owner={r.owner} showUser />,
				value: r.spend,
			}))}
			foot={
				<Link to="/service-accounts" className="hover:text-foreground">
					{more > 0
						? `${more} more in Service accounts →`
						: "Open Service accounts →"}
				</Link>
			}
		/>
	);
}
