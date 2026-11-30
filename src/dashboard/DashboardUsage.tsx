import { Link } from "@tanstack/react-router";
import { Suspense } from "react";
import { DelayedFallback } from "@/shared/DelayedFallback";
import { FigureRowSkeleton } from "@/shared/FigureRow";
import { NO_TRAFFIC_ACTION, NoTraffic } from "@/shared/NoTraffic";
import { Section, SectionSkeleton } from "@/shared/Section";
import { AgentsBlock } from "./AgentsBlock";
import { AttentionList } from "./AttentionList";
import { CredentialsBlock } from "./CredentialsBlock";
import { Headline } from "./Headline";
import { HealthBlock } from "./HealthBlock";
import { LimitsBlock } from "./LimitsBlock";
import { TeamsBlock } from "./TeamsBlock";
import { TrafficChart } from "./TrafficChart";
import { useDashboardTraffic } from "./useDashboardTraffic";

const SPLIT = "grid gap-14 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]";
const BLOCKS = "grid gap-14 xl:grid-cols-2";

function AttentionSection() {
	return (
		<Section title="Needs attention" meta="last 24h">
			<Suspense
				fallback={
					<DelayedFallback>
						<p className="text-label text-ink-3">Checking…</p>
					</DelayedFallback>
				}
			>
				<AttentionList />
			</Suspense>
		</Section>
	);
}

/** What the workspace holds, each block with the shortcut that adds to it. */
function Blocks() {
	return (
		<div className={BLOCKS}>
			<AgentsBlock />
			<CredentialsBlock />
			<TeamsBlock />
			<LimitsBlock />
		</div>
	);
}

/** The period's figures, the workspace's blocks and its traffic, or one
 * statement in the traffic's place when there was none. Sits under a single
 * boundary so the blocks appear together. */
export function DashboardUsage() {
	const { hasTraffic, period } = useDashboardTraffic();

	if (!hasTraffic) {
		return (
			<div className="grid gap-14">
				<div className={SPLIT}>
					<NoTraffic
						title={`No traffic ${period}`}
						actions={
							<>
								<Link to="/keys/new" className={NO_TRAFFIC_ACTION}>
									Issue a key →
								</Link>
								<Link to="/logs" className={NO_TRAFFIC_ACTION}>
									Open logs →
								</Link>
							</>
						}
					>
						Requests sent through this relay show up here: spend, tokens, the
						models they reached and how fast they answered.
					</NoTraffic>
					<AttentionSection />
				</div>
				<Blocks />
			</div>
		);
	}

	return (
		<div className="grid gap-14">
			<Headline />
			<AttentionSection />
			<Blocks />
			<div className={SPLIT}>
				<TrafficChart />
				<HealthBlock />
			</div>
			<div className="flex justify-end text-meta text-ink-3">
				<Link to="/usage" className="hover:text-foreground">
					Busiest hours, breakdowns and trends in Usage →
				</Link>
			</div>
		</div>
	);
}

/** {@link DashboardUsage} while its first data loads, block for block. */
export function DashboardUsageSkeleton() {
	return (
		<div className="grid gap-14">
			<FigureRowSkeleton trend />
			<AttentionSection />
			<div className={BLOCKS}>
				<SectionSkeleton title="Agents" height="h-[220px]" />
				<SectionSkeleton title="Credentials" height="h-[220px]" />
				<SectionSkeleton height="h-[220px]" />
				<SectionSkeleton title="Limits" height="h-[220px]" />
			</div>
			<div className={SPLIT}>
				<SectionSkeleton title="Traffic by model" height="h-[260px]" />
				<SectionSkeleton title="Health" height="h-[260px]" />
			</div>
		</div>
	);
}
