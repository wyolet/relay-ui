import type { Project } from "@/api/types/project";
import { OwnerSection } from "@/projects/OwnerSection";
import { useProjectRail } from "@/projects/useProjectRail";
import { MembersSection } from "@/role-bindings/MembersSection";
import { RailRows } from "@/shared/RailRows";

/** The project's team, who holds a role in it, and its service accounts. */
export function ProjectRail({ project }: { project: Project }) {
	const rail = useProjectRail(project);
	return (
		<>
			<OwnerSection owner={rail.owner} />
			<MembersSection members={rail.members} scope="project" />
			<RailRows
				title="Service accounts"
				kind="serviceaccount"
				rows={rail.serviceAccounts}
				empty="This project has no service accounts yet."
			/>
		</>
	);
}
