import { Link, useNavigate } from "@tanstack/react-router";
import { Boxes, KeyRound, Link2, ShieldCheck, Users } from "lucide-react";
import { AccountPolicy } from "@/account-policy/AccountPolicy";
import { InheritedPolicies } from "@/account-policy/InheritedPolicies";
import { useKeysForPrincipals } from "@/api/hooks/keys";
import { useProjectPolicies } from "@/api/hooks/policies";
import {
	projectReferencesQueryOptions,
	useDeleteProject,
	useProject,
	useProjectReferences,
} from "@/api/hooks/projects";
import { useServiceAccountsInProject } from "@/api/hooks/serviceAccounts";
import { resolveWindow, useScopeSpend } from "@/api/hooks/usage";
import { displayLabel } from "@/lib/displayLabel";
import { EraseBodiesButton } from "@/logs/EraseBodiesButton";
import { ProjectRail } from "@/projects/ProjectRail";
import { useToggleProjectEnabled } from "@/projects/useToggleProjectEnabled";
import { ScopeRoleBindingsCard } from "@/role-bindings/ScopeRoleBindingsCard";
import { BackLink } from "@/shared/BackLink";
import { Chip } from "@/shared/Chip";
import { DeleteConfirm } from "@/shared/DeleteConfirm";
import {
	DetailCard,
	DetailEmpty,
	DetailListRow,
	DetailRow,
} from "@/shared/DetailCard";
import { DetailHeaderActions } from "@/shared/DetailHeaderActions";
import { DetailPageHeader } from "@/shared/DetailPageHeader";
import { DetailWithRail } from "@/shared/DetailRail";
import { ReferencesList } from "@/shared/ReferencesList";
import { StatusBadge } from "@/shared/StatusBadge";
import { useConfirmedDelete } from "@/shared/useConfirmedDelete";
import { ShortcutActions } from "@/shortcuts/ShortcutActions";
import { ScopeSpendCard } from "@/teams/ScopeSpendCard";

export function ProjectDetailView({ name }: { name: string }) {
	const { data: project } = useProject(name);
	const { data: refs } = useProjectReferences(project.metadata.id);
	const projectId = project.metadata.id ?? "";
	const serviceAccounts = useServiceAccountsInProject(projectId);
	const serviceAccountIds = (serviceAccounts.data?.items ?? [])
		.map((sa) => sa.metadata.id ?? "")
		.filter((id) => id.length > 0);
	const keys = useKeysForPrincipals(serviceAccountIds);
	const policies = useProjectPolicies(projectId);
	const period = resolveWindow("month");
	const { spend, unavailable } = useScopeSpend(
		"project_id",
		projectId,
		"model",
		period,
	);
	const navigate = useNavigate();
	const del = useConfirmedDelete(useDeleteProject(), {
		references: projectReferencesQueryOptions,
		noun: "project",
		onDeleted: () => void navigate({ to: "/projects" }),
	});
	const { setEnabled, isPending: isToggling } = useToggleProjectEnabled();

	const enabled = project.spec.enabled !== false;
	const labels = Object.entries(project.metadata.labels ?? {});
	const serviceAccountNames = new Map(
		(serviceAccounts.data?.items ?? []).map((sa) => [
			sa.metadata.id ?? "",
			displayLabel(sa.metadata),
		]),
	);

	return (
		<div>
			<DetailPageHeader
				back={<BackLink to="/projects">Projects</BackLink>}
				icon={Boxes}
				metadata={project.metadata}
				badges={<StatusBadge enabled={enabled} />}
			>
				<DetailHeaderActions
					enabled={enabled}
					onToggle={() => void setEnabled(project, !enabled)}
					toggling={isToggling}
					onDelete={() =>
						del.request({
							id: projectId,
							name: project.metadata.name,
							label: displayLabel(project.metadata),
						})
					}
					editLink={({ className, content }) => (
						<Link
							to="/projects/$name/edit"
							params={{ name }}
							className={className}
						>
							{content}
						</Link>
					)}
				>
					<ShortcutActions
						target={{
							kind: "project",
							id: projectId,
							name: project.metadata.name,
							label: displayLabel(project.metadata),
						}}
					/>
					<EraseBodiesButton
						scope={{
							project: {
								id: projectId,
								name: project.metadata.name,
								label: displayLabel(project.metadata),
								kind: "project",
							},
						}}
					/>
				</DetailHeaderActions>
			</DetailPageHeader>

			<DetailWithRail rail={<ProjectRail project={project} />}>
				<DetailCard title="Configuration" icon={Users}>
					<dl className="divide-y divide-border">
						<AccountPolicy
							accountRef={{ ownerOf: { kind: "project", id: projectId } }}
							attachFor={displayLabel(project.metadata)}
						/>
						<InheritedPolicies
							accountRef={{ ownerOf: { kind: "project", id: projectId } }}
						/>
						{labels.length > 0 && (
							<DetailRow label="Labels">
								<div className="flex flex-wrap gap-1.5">
									{labels.map(([k, v]) => (
										<Chip key={k} label={`${k}=${v}`} mono />
									))}
								</div>
							</DetailRow>
						)}
					</dl>
				</DetailCard>

				<ScopeSpendCard
					spend={spend}
					unavailable={unavailable}
					breakdownLabel="By model"
					renderKey={(key) => <span className="font-mono">{key || "—"}</span>}
				/>

				<DetailCard title="Keys" icon={KeyRound}>
					{(keys.data?.items ?? []).length === 0 ? (
						<DetailEmpty>
							No keys are issued to this project's service accounts.
						</DetailEmpty>
					) : (
						<ul className="divide-y divide-border">
							{(keys.data?.items ?? []).map((k) => (
								<DetailListRow key={k.metadata.name}>
									<Link
										to="/keys/$name"
										params={{ name: k.metadata.name }}
										className="text-foreground hover:underline"
									>
										{displayLabel(k.metadata)}
									</Link>
									<span className="text-muted-foreground">
										{serviceAccountNames.get(k.spec.principal.id) ?? "—"}
									</span>
								</DetailListRow>
							))}
						</ul>
					)}
				</DetailCard>

				<DetailCard title="Policies" icon={ShieldCheck}>
					{(policies.data?.items ?? []).length === 0 ? (
						<DetailEmpty>This project owns no policies.</DetailEmpty>
					) : (
						<ul className="divide-y divide-border">
							{(policies.data?.items ?? []).map((p) => (
								<DetailListRow key={p.metadata.name}>
									<Link
										to="/policies/$name"
										params={{ name: p.metadata.name }}
										className="text-foreground hover:underline"
									>
										{displayLabel(p.metadata)}
									</Link>
									<StatusBadge enabled={p.spec.enabled !== false} />
								</DetailListRow>
							))}
						</ul>
					)}
				</DetailCard>

				<ScopeRoleBindingsCard scopeKind="project" scopeId={projectId} />

				<DetailCard title="References" icon={Link2}>
					<ReferencesList
						items={refs.items}
						empty="Nothing points at this project yet."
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
