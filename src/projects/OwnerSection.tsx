import type { OwnerRow } from "@/projects/useOwnerRow";
import {
	RailEmpty,
	RailEntry,
	RailList,
	RailSection,
} from "@/shared/DetailRail";
import { Monogram } from "@/shared/Monogram";
import { ResourceLink } from "@/shared/ResourceLink";

const NOUN: Record<OwnerRow["kind"], string | undefined> = {
	team: "Team",
	project: "Project",
	user: "User",
	organization: undefined,
};

/** The rail's owner entry: the team, project, user or organization the row belongs to. */
export function OwnerSection({ owner }: { owner: OwnerRow | undefined }) {
	return (
		<RailSection title="Owner">
			{owner ? (
				<RailList>
					<RailEntry
						mark={<Monogram kind={owner.kind} name={owner.label} />}
						sub={owner.self ? "You" : NOUN[owner.kind]}
					>
						{owner.name === undefined ? (
							<span className="truncate">{owner.label}</span>
						) : (
							<ResourceLink kind={owner.kind} id={owner.id} name={owner.name}>
								{owner.label}
							</ResourceLink>
						)}
					</RailEntry>
				</RailList>
			) : (
				<RailEmpty>Names no owner.</RailEmpty>
			)}
		</RailSection>
	);
}
