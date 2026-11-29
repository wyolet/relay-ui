import { Suspense } from "react";
import type { AccessTarget, AccessTargetKind } from "@/access/accessTarget";
import { ReviewStep } from "@/access/ReviewStep";
import { SavedStep } from "@/access/SavedStep";
import { SetAccessStep } from "@/access/SetAccessStep";
import {
	type AccessOffers,
	type KnownCase,
	type OpenedAccess,
	useAccessCase,
	useAccessOpening,
} from "@/access/useAccessOpening";
import { useAccessTarget } from "@/access/useAccessTarget";
import {
	ACCESS_FORM_STEPS,
	type AccessFormStep,
	useSetAccessForm,
} from "@/access/useSetAccessForm";
import { PolicySetAbove } from "@/policy-bindings/PolicyLine";
import { PageLoader } from "@/shared/Spinner";
import { StepForm } from "@/shared/StepForm";
import { ShortcutHeader } from "@/shortcuts/ShortcutHeader";
import { useOpenTarget } from "@/shortcuts/TargetLink";
import {
	TARGET_STEP,
	type TargetPicking,
	TargetStep,
} from "@/shortcuts/TargetStep";

const STEP_LABELS: Record<AccessFormStep, string> = {
	access: "Access",
	review: "Review",
};

const STEPS = [
	...ACCESS_FORM_STEPS.map((id) => ({ id, label: STEP_LABELS[id] })),
	{ id: "saved", label: "Done" },
];

function Header({
	kind,
	name,
	back,
	subject,
	picking,
}: {
	kind: AccessTargetKind | undefined;
	name?: string;
	back: string;
	subject?: string;
	picking?: TargetPicking | undefined;
}) {
	return (
		<ShortcutHeader
			kind={picking ? undefined : kind}
			name={name}
			back={picking ? "Dashboard" : back}
			title="Set access"
			description={
				subject
					? `What ${subject} may use: provider accounts and models. Saving replaces what it has now.`
					: "What a team, project or agent may use."
			}
		/>
	);
}

function SetAccessForm({
	target,
	offers,
	opened,
	picking,
}: {
	target: AccessTarget;
	offers: AccessOffers;
	opened: OpenedAccess;
	picking: TargetPicking | undefined;
}) {
	const access = useSetAccessForm(target, offers, opened);
	const openTarget = useOpenTarget();
	const { step, saved } = access;
	return (
		<StepForm
			steps={STEPS}
			form={access}
			finishLabel="Save access"
			finishDisabled={access.finishDisabled}
			runTitle="Saving the access"
			result={saved && <SavedStep saved={saved} target={target} />}
			onCancel={
				picking ? picking.cancel : () => openTarget(target.kind, target.name)
			}
			{...(picking
				? {
						lead: {
							...TARGET_STEP,
							onBack: () => picking.repick(target.kind),
						},
					}
				: {})}
		>
			{step === "access" && <SetAccessStep access={access} />}
			{step === "review" && <ReviewStep access={access} />}
		</StepForm>
	);
}

/** The form once the offers and the fields they fill are read. */
function SetAccessOffers({
	target,
	known,
	picking,
}: {
	target: AccessTarget;
	known: KnownCase;
	picking: TargetPicking | undefined;
}) {
	const { opened, offers } = useAccessOpening(target, known);
	if (!opened) return <PageLoader />;
	return (
		<SetAccessForm
			target={target}
			offers={offers}
			opened={opened}
			picking={picking}
		/>
	);
}

/** What the target is under now; a policy set above the caller offers no fields. */
function SetAccessOpening({
	target,
	picking,
}: {
	target: AccessTarget;
	picking: TargetPicking | undefined;
}) {
	const state = useAccessCase(target);
	switch (state.status) {
		case "loading":
			return <PageLoader />;
		case "above":
			return <PolicySetAbove message={state.message} />;
		case "failed":
			return (
				<p role="alert" className="text-xs text-destructive">
					{state.message}
				</p>
			);
		case "known":
			return (
				<SetAccessOffers
					target={target}
					known={state.known}
					picking={picking}
				/>
			);
	}
}

/** The Set access page for the team, project or service account `kind` + `id` name. */
function SetAccessFor({
	kind,
	id,
	picking,
}: {
	kind: AccessTargetKind;
	id: string;
	picking: TargetPicking | undefined;
}) {
	const state = useAccessTarget(kind, id);
	if (state.status === "loading") return <PageLoader />;
	if (state.status !== "ready") {
		return (
			<div>
				<Header kind={kind} back="Back" picking={picking} />
				<p className="text-xs text-muted-foreground">
					{state.status === "noAccount"
						? `Relay hasn't opened ${state.label}'s account yet. Reload in a moment.`
						: "Not found: there is no such team, project or service account."}
				</p>
			</div>
		);
	}
	const { target } = state;
	return (
		<div>
			<Header
				kind={target.kind}
				name={target.name}
				back={target.label}
				subject={target.label}
				picking={picking}
			/>
			<Suspense fallback={<PageLoader />}>
				<SetAccessOpening target={target} picking={picking} />
			</Suspense>
		</div>
	);
}

/** Set access for a target, or the step that picks one first. */
export function SetAccess({
	kind,
	id,
	picking,
}: {
	kind: AccessTargetKind | undefined;
	id: string | undefined;
	picking: TargetPicking | undefined;
}) {
	if (kind && id) return <SetAccessFor kind={kind} id={id} picking={picking} />;
	return (
		<div>
			<Header kind={undefined} back="Dashboard" />
			{picking ? (
				<TargetStep
					steps={STEPS}
					initialKind={kind}
					onPick={picking.pick}
					onCancel={picking.cancel}
				/>
			) : (
				<p className="text-xs text-muted-foreground">
					Not found: there is no such team, project or service account.
				</p>
			)}
		</div>
	);
}
