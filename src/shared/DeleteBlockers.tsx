import { AlertBanner } from "@/shared/AlertBanner";
import { joinList } from "@/shared/deleteOutcome";
import { ReferringRows } from "@/shared/ReferringRows";
import { kindCount, type ReferringKind } from "@/shared/referringKinds";

/**
 * The rows a delete refuses for, by kind, each once with how it points at the
 * target. Rows open in a new tab, so the dialog stays.
 */
export function DeleteBlockers({
	kinds,
	live = false,
}: {
	kinds: readonly ReferringKind[];
	/** The list is read again when the tab regains focus. */
	live?: boolean;
}) {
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
			{joinList(kinds.map(kindCount))} still{" "}
			{kinds.reduce((n, k) => n + k.rows.length + k.hidden, 0) === 1
				? "points"
				: "point"}{" "}
			at it. Delete or move them first,{" "}
			{live
				? "and the list updates when you come back to this tab."
				: "then delete again."}
		</AlertBanner>
	);
}
