import type { ReactNode } from "react";
import {
	RailEmpty,
	RailEntry,
	RailList,
	RailSection,
} from "@/shared/DetailRail";
import { Monogram } from "@/shared/Monogram";
import { ResourceLink } from "@/shared/ResourceLink";

/** A row the rail lists, with its one line of state. */
export interface RailRow {
	id: string;
	name: string;
	label: string;
	line: string;
}

type RailRowKind = "key" | "account" | "project" | "serviceaccount";

const LINK_KIND: Record<RailRowKind, string> = {
	key: "key",
	account: "account",
	project: "project",
	serviceaccount: "service-account",
};

/** A rail section of rows of one kind, each linked, its state under the name. Nothing while `rows` loads. */
export function RailRows({
	title,
	kind,
	rows,
	empty,
	action,
}: {
	title: string;
	kind: RailRowKind;
	rows: readonly RailRow[] | undefined;
	empty: string;
	action?: ReactNode;
}) {
	if (rows === undefined) return null;
	return (
		<RailSection title={title} count={rows.length} action={action}>
			{rows.length === 0 ? (
				<RailEmpty>{empty}</RailEmpty>
			) : (
				<RailList>
					{rows.map((r) => (
						<RailEntry
							key={r.id}
							mark={<Monogram kind={kind} name={r.label} />}
							sub={r.line}
						>
							<ResourceLink kind={LINK_KIND[kind]} id={r.id} name={r.name}>
								{r.label}
							</ResourceLink>
						</RailEntry>
					))}
				</RailList>
			)}
		</RailSection>
	);
}
