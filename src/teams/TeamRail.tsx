import { Link } from "@tanstack/react-router";
import type { Team } from "@/api/types/team";
import { OwnerSection } from "@/projects/OwnerSection";
import { MembersSection } from "@/role-bindings/MembersSection";
import { RailRows } from "@/shared/RailRows";
import { useTeamRail } from "@/teams/useTeamRail";

/** The team's owner and members, its projects, and the service accounts it owns. */
export function TeamRail({ team }: { team: Team }) {
	const rail = useTeamRail(team);
	return (
		<>
			<OwnerSection owner={rail.owner} />
			<MembersSection members={rail.members} scope="team" />
			<RailRows
				title="Projects"
				kind="project"
				rows={rail.projects}
				empty="This team has no projects yet."
				action={
					<Link
						to="/projects/new"
						search={{ team_id: team.metadata.id ?? "" }}
						className="text-foot text-ink-3 hover:text-foreground"
					>
						New project
					</Link>
				}
			/>
			<RailRows
				title="Service accounts"
				kind="serviceaccount"
				rows={rail.serviceAccounts}
				empty="The team owns no service accounts directly."
			/>
		</>
	);
}
