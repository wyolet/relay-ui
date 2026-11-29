import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Boxes, Plus } from "lucide-react";
import {
	type ProjectsListParams,
	projectReferencesQueryOptions,
	useDeleteProject,
	useProjectsList,
} from "@/api/hooks/projects";
import { useTeams } from "@/api/hooks/teams";
import { buttonVariants } from "@/components/ui/button";
import { FilterBar } from "@/filters/FilterBar";
import { toolbarMainActionClassName } from "@/filters/ToolbarActions";
import { activeFilterCount } from "@/filters/toQueryParams";
import type { FilterDef, FilterState } from "@/filters/types";
import { displayLabel, hasDisplayName } from "@/lib/displayLabel";
import { useToggleProjectEnabled } from "@/projects/useToggleProjectEnabled";
import { DeleteConfirm } from "@/shared/DeleteConfirm";
import { RowMenu } from "@/shared/RowMenu";
import { StaleContent } from "@/shared/StaleContent";
import { Switch } from "@/shared/Switch";
import { TableEmpty } from "@/shared/TableEmpty";
import { Th } from "@/shared/Th";
import { useConfirmedDelete } from "@/shared/useConfirmedDelete";
import { useDeferredSearch } from "@/shared/useDeferredSearch";

/** Filters rendered above the table, all served by GET /projects. */
export const PROJECT_FILTERS = [
	{
		key: "q",
		type: "search",
		label: "Search",
		placeholder: "Search projects",
		default: "",
	},
	{
		key: "enabled",
		type: "select",
		label: "Status",
		default: "all",
		options: [
			{ value: "all", label: "Any status" },
			{ value: "true", label: "Enabled" },
			{ value: "false", label: "Disabled" },
		],
	},
] as const satisfies readonly FilterDef[];

/** Map the route's filter state onto GET /projects query params. */
export function toProjectsParams(search: {
	q: string;
	enabled: "all" | "true" | "false";
	team_id: string;
}): ProjectsListParams {
	const params: ProjectsListParams = {};
	const q = search.q.trim();
	if (q) params.q = q;
	if (search.enabled !== "all") params.enabled = search.enabled === "true";
	if (search.team_id) params.team_id = [search.team_id];
	return params;
}

export function ProjectsTable() {
	const navigate = useNavigate({ from: "/projects" });
	const live = useSearch({ from: "/_authenticated/projects/" });
	const { search, isStale } = useDeferredSearch(live);
	const { data } = useProjectsList(toProjectsParams(search));
	const { data: teamsData } = useTeams();
	const del = useConfirmedDelete(useDeleteProject(), {
		references: projectReferencesQueryOptions,
		noun: "project",
	});
	const { setEnabled } = useToggleProjectEnabled();

	const teams = new Map<string, { name: string; label: string }>();
	for (const t of teamsData.items ?? []) {
		if (t.metadata.id)
			teams.set(t.metadata.id, {
				name: t.metadata.name,
				label: displayLabel(t.metadata),
			});
	}

	const items = data.items ?? [];
	const filtered = activeFilterCount(PROJECT_FILTERS, { ...search }) > 0;

	function patch(next: FilterState) {
		void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true });
	}

	return (
		<div>
			<FilterBar
				defs={PROJECT_FILTERS}
				state={{ q: live.q, enabled: live.enabled }}
				onChange={patch}
				className="mb-3"
				actions={
					<Link to="/projects/new" className={toolbarMainActionClassName}>
						<Plus data-icon="inline-start" className="w-3.5 h-3.5" />
						New project
					</Link>
				}
			/>

			<StaleContent stale={isStale}>
				{items.length === 0 ? (
					<TableEmpty icon={Boxes}>
						{!filtered ? (
							<>
								<p className="text-sm font-medium text-foreground mb-1">
									No projects yet
								</p>
								<p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">
									A project lives in a team and owns the service accounts, keys,
									and policies that author requests.
								</p>
								<Link
									to="/projects/new"
									className={buttonVariants({ variant: "default", size: "lg" })}
								>
									<Plus data-icon="inline-start" className="w-4 h-4" />
									Create project
								</Link>
							</>
						) : (
							<p className="text-sm text-muted-foreground">
								No projects match this filter.
							</p>
						)}
					</TableEmpty>
				) : (
					<div className="overflow-x-auto rounded-lg border border-border bg-card">
						<table className="w-full border-collapse">
							<thead className="bg-muted/40">
								<tr>
									<Th variant="column">Name</Th>
									<Th variant="column">Team</Th>
									<th
										scope="col"
										className="w-12 px-3 py-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
									>
										On
									</th>
									<th
										scope="col"
										className="w-10 px-3 py-2"
										aria-label="Actions"
									/>
								</tr>
							</thead>
							<tbody>
								{items.map((project) => {
									const enabled = project.spec.enabled ?? true;
									const team = teams.get(project.spec.teamId);
									return (
										<tr
											key={project.metadata.name}
											className={[
												"border-t border-border transition-colors",
												enabled
													? "hover:bg-muted/40"
													: "bg-muted/30 text-muted-foreground/70",
											].join(" ")}
										>
											<td className="px-3 py-2">
												<Link
													to="/projects/$name"
													params={{ name: project.metadata.name }}
													className="text-sm font-medium text-foreground hover:underline"
												>
													{displayLabel(project.metadata)}
												</Link>
												{hasDisplayName(project.metadata) && (
													<div className="font-mono text-[11px] text-muted-foreground">
														{project.metadata.name}
													</div>
												)}
											</td>
											<td className="px-3 py-2 text-xs text-foreground">
												{team ? (
													<Link
														to="/teams/$name"
														params={{ name: team.name }}
														className="hover:underline"
													>
														{team.label}
													</Link>
												) : (
													`Unknown (${project.spec.teamId.slice(0, 6)}…)`
												)}
											</td>
											<td className="px-3 py-2">
												<Switch
													checked={enabled}
													onChange={(next) => void setEnabled(project, next)}
													label={`Toggle ${project.metadata.name}`}
												/>
											</td>
											<td className="px-3 py-2 text-right">
												<RowMenu
													actions={[
														{
															label: "Edit",
															render: (
																<Link
																	to="/projects/$name/edit"
																	params={{ name: project.metadata.name }}
																/>
															),
														},
														{
															label: "Delete",
															danger: true,
															onClick: () =>
																del.request({
																	id: project.metadata.id ?? "",
																	name: project.metadata.name,
																	label: displayLabel(project.metadata),
																}),
														},
													]}
												/>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</StaleContent>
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
