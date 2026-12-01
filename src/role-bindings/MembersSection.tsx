import type { ScopeMember } from "@/role-bindings/scopeMembers";
import {
	RailEmpty,
	RailEntry,
	RailList,
	RailSection,
} from "@/shared/DetailRail";
import { Monogram } from "@/shared/Monogram";
import { ResourceLink } from "@/shared/ResourceLink";

const LINK_KIND: Record<ScopeMember["kind"], string> = {
	user: "user",
	group: "group",
	serviceaccount: "service-account",
};

/** The rail's members: who holds a role at the scope, the roles under each name. */
export function MembersSection({
	members,
	scope,
}: {
	members: readonly ScopeMember[];
	scope: "team" | "project";
}) {
	return (
		<RailSection title="Members" count={members.length}>
			{members.length === 0 ? (
				<RailEmpty>No one holds a role in this {scope} yet.</RailEmpty>
			) : (
				<RailList>
					{members.map((m) => (
						<RailEntry
							key={`${m.kind}:${m.id}`}
							mark={<Monogram kind={m.kind} name={m.label} />}
							sub={m.roles.join(", ")}
						>
							{m.name === undefined ? (
								<span className="truncate">{m.label}</span>
							) : (
								<ResourceLink
									kind={LINK_KIND[m.kind]}
									id={m.name}
									name={m.name}
								>
									{m.label}
								</ResourceLink>
							)}
						</RailEntry>
					))}
				</RailList>
			)}
		</RailSection>
	);
}
