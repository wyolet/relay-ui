import { AlertBanner } from "@/shared/AlertBanner";
import type { DeletePlanView } from "@/shared/deletePlanView";
import { ReferringRows } from "@/shared/ReferringRows";

function HiddenLine({ count }: { count: number }) {
	if (count === 0) return null;
	return (
		<p className="text-meta text-ink-3">
			{count === 1 ? "1 more you can't see." : `${count} more you can't see.`}
		</p>
	);
}

function ImplicitLine({ count }: { count: number }) {
	if (count === 0) return null;
	return (
		<p className="text-meta text-ink-3">
			{count === 1
				? "Its own account goes with it too."
				: `${count} of its own accounts go with it too.`}
		</p>
	);
}

/**
 * A delete plan in the dialog: what blocks it (fix first), what goes with it
 * (agreed to by confirming) and what changes (a warning). Rows open in a new
 * tab, so the dialog stays.
 */
export function DeletePlanRows({
	plan,
	changed,
}: {
	plan: DeletePlanView;
	/** Relay answered a new plan to the last confirm. */
	changed: boolean;
}) {
	const goes = plan.deletes.length > 0 || plan.deletesHidden > 0;
	const changes = plan.changes.length > 0 || plan.changesHidden > 0;
	return (
		<div className="grid gap-3">
			{changed && (
				<AlertBanner severity="warn" title="Something changed">
					What the delete takes changed since the dialog opened. Check it and
					confirm again.
				</AlertBanner>
			)}
			{plan.blocked && (
				<AlertBanner
					severity="error"
					title="Fix these first"
					body={
						<div className="grid gap-2 px-3 py-2.5">
							<ReferringRows kinds={plan.blocks} newTab />
							<HiddenLine count={plan.blocksHidden} />
						</div>
					}
				>
					The delete would leave these broken. Change them, and the list updates
					when you come back to this tab.
				</AlertBanner>
			)}
			{goes && (
				<section aria-label="Deleted with it" className="grid gap-2">
					<h3 className="text-label font-medium">Deleted with it</h3>
					<ReferringRows kinds={plan.deletes} newTab />
					<HiddenLine count={plan.deletesHidden} />
					<ImplicitLine count={plan.implicit} />
				</section>
			)}
			{!goes && <ImplicitLine count={plan.implicit} />}
			{changes && (
				<AlertBanner
					severity="warn"
					title="Changed by the delete"
					body={
						<div className="grid gap-2 px-3 py-2.5">
							<ReferringRows kinds={plan.changes} newTab />
							<HiddenLine count={plan.changesHidden} />
						</div>
					}
				>
					These stay and lose their link to what is deleted.
				</AlertBanner>
			)}
		</div>
	);
}
