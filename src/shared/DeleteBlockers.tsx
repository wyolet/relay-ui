import type { BlockerGroup } from "@/api/types/errors";
import { AlertBanner } from "@/shared/AlertBanner";
import { joinList } from "@/shared/deleteOutcome";
import { ReferringRows } from "@/shared/ReferringRows";
import { blockerKinds, kindCount } from "@/shared/referringKinds";

/** The rows that refused a delete, by kind, each once with how it points at the target. Rows open in a new tab, so the dialog stays. */
export function DeleteBlockers({
	groups,
}: {
	groups: readonly BlockerGroup[];
}) {
	const kinds = blockerKinds(groups);
	return (
		<AlertBanner
			severity="error"
			title="Still in use"
			body={
				<div className="px-3 py-2.5">
					<ReferringRows
						kinds={kinds}
						newTab
						marker={(row) =>
							row.detachable && (
								<span className="block text-foot text-ink-3">
									Can be unlinked
								</span>
							)
						}
					/>
				</div>
			}
		>
			{joinList(kinds.map(kindCount))} still point at it. Delete or move them
			first, then delete again.
		</AlertBanner>
	);
}
