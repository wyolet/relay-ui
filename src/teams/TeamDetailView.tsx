import { Link, useNavigate } from "@tanstack/react-router";
import { Building2, Link2, Users } from "lucide-react";
import { useProjectsInTeam } from "@/api/hooks/projects";
import {
	teamReferencesQueryOptions,
	useDeleteTeam,
	useTeam,
	useTeamReferences,
} from "@/api/hooks/teams";
import { resolveWindow, useScopeSpend } from "@/api/hooks/usage";
import { displayLabel } from "@/lib/displayLabel";
import { AccountPolicy } from "@/policy-bindings/AccountPolicy";
import { ScopeRoleBindingsCard } from "@/role-bindings/ScopeRoleBindingsCard";
import { BackLink } from "@/shared/BackLink";
import { Chip } from "@/shared/Chip";
import { DeleteConfirm } from "@/shared/DeleteConfirm";
import { DetailCard } from "@/shared/DetailCard";
import { DetailHeaderActions } from "@/shared/DetailHeaderActions";
import { DetailPageHeader } from "@/shared/DetailPageHeader";
import { DetailWithRail } from "@/shared/DetailRail";
import { ReferencesList } from "@/shared/ReferencesList";
import { StatusBadge } from "@/shared/StatusBadge";
import { useConfirmedDelete } from "@/shared/useConfirmedDelete";
import { ShortcutActions } from "@/shortcuts/ShortcutActions";
import { ScopeSpendCard } from "@/teams/ScopeSpendCard";
import { TeamRail } from "@/teams/TeamRail";
import { useToggleTeamEnabled } from "@/teams/useToggleTeamEnabled";

export function TeamDetailView({ name }: { name: string }) {
	const { data: team } = useTeam(name);
	const { data: refs } = useTeamReferences(team.metadata.id);
	const teamId = team.metadata.id ?? "";
	const projects = useProjectsInTeam(teamId);
	const period = resolveWindow("month");
	const { spend, unavailable } = useScopeSpend(
		"team_id",
		teamId,
		"project_id",
		period,
	);
	const { setEnabled, isPending: isToggling } = useToggleTeamEnabled();
	const navigate = useNavigate();
	const del = useConfirmedDelete(useDeleteTeam(), {
		references: teamReferencesQueryOptions,
		noun: "team",
		onDeleted: () => void navigate({ to: "/teams" }),
	});

	const enabled = team.spec.enabled !== false;
	const labels = Object.entries(team.metadata.labels ?? {});
	const projectItems = projects.data?.items ?? [];
	const projectNames = new Map(
		projectItems.map((p) => [
			p.metadata.id ?? "",
			{ name: p.metadata.name, label: displayLabel(p.metadata) },
		]),
	);

	return (
		<div>
			<DetailPageHeader
				back={<BackLink to="/teams">Teams</BackLink>}
				icon={Users}
				metadata={team.metadata}
				badges={<StatusBadge enabled={enabled} />}
			>
				<DetailHeaderActions
					enabled={enabled}
					onToggle={() => void setEnabled(team, !enabled)}
					toggling={isToggling}
					onDelete={() =>
						del.request({
							id: teamId,
							name: team.metadata.name,
							label: displayLabel(team.metadata),
						})
					}
					editLink={({ className, content }) => (
						<Link
							to="/teams/$name/edit"
							params={{ name }}
							className={className}
						>
							{content}
						</Link>
					)}
				>
					<ShortcutActions
						target={{
							kind: "team",
							id: teamId,
							name: team.metadata.name,
							label: displayLabel(team.metadata),
						}}
					/>
				</DetailHeaderActions>
			</DetailPageHeader>

			<DetailWithRail rail={<TeamRail team={team} />}>
				{labels.length > 0 && (
					<DetailCard title="Labels" icon={Users}>
						<div className="flex flex-wrap gap-1.5">
							{labels.map(([k, v]) => (
								<Chip key={k} label={`${k}=${v}`} mono />
							))}
						</div>
					</DetailCard>
				)}

				<DetailCard title="Account" icon={Building2}>
					<dl className="divide-y divide-border">
						<AccountPolicy
							accountRef={{ ownerOf: { kind: "team", id: teamId } }}
							attach={{
								label: displayLabel(team.metadata),
								owner: { kind: "team", id: teamId },
							}}
						/>
					</dl>
				</DetailCard>

				<ScopeSpendCard
					spend={spend}
					unavailable={unavailable}
					breakdownLabel="By project"
					renderKey={(key) => {
						const p = projectNames.get(key);
						return p ? (
							<Link
								to="/projects/$name"
								params={{ name: p.name }}
								className="hover:underline"
							>
								{p.label}
							</Link>
						) : (
							<span className="font-mono">{key.slice(0, 8)}…</span>
						);
					}}
				/>

				<ScopeRoleBindingsCard scopeKind="team" scopeId={teamId} />

				<DetailCard title="References" icon={Link2}>
					<ReferencesList
						items={refs.items}
						empty="Nothing points at this team yet."
					/>
				</DetailCard>
			</DetailWithRail>

			{del.target && (
				<DeleteConfirm
					resourceName={del.target.name}
					onConfirm={() => void del.confirm()}
					onCancel={del.cancel}
					isPending={del.isPending}
					error={del.error}
					blocking={del.blocking}
					checking={del.checking}
				/>
			)}
		</div>
	);
}
