import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { WriteRunPhase, WriteStatus } from "@/hooks/useWriteRunner";
import { StickyFooter } from "@/shared/FormFooter";
import { Stepper, type StepperStep } from "@/shared/Stepper";
import { WriteRun } from "@/shared/WriteRun";

export interface StepFormWrites {
	phase: WriteRunPhase;
	steps: readonly {
		write: { id: string; label: string };
		status: WriteStatus;
	}[];
	doneCount: number;
	error: string | null;
	retry: () => Promise<unknown>;
	reset: () => void;
}

export interface StepFormState {
	stepIndex: number;
	lastStep: boolean;
	next: () => void;
	back: () => void;
	writes: StepFormWrites;
}

/**
 * A multi-step form whose last step sends a list of writes: the open step
 * with Cancel, Back and Next, then the run, then `result` once it is done.
 */
export function StepForm({
	steps,
	form,
	finishLabel,
	finishDisabled = false,
	runTitle,
	result,
	onCancel,
	lead,
	children,
}: {
	/** The form's steps, then the one the result shows under. */
	steps: readonly StepperStep[];
	form: StepFormState;
	/** The last step's submit, e.g. "Create agent". */
	finishLabel: string;
	/** The last step has nothing to send; its own fields say why. */
	finishDisabled?: boolean;
	/** What the run makes, e.g. "Creating the agent". */
	runTitle: string;
	/** Shown once the run is done; until it is set the run stays on screen. */
	result: ReactNode;
	onCancel: () => void;
	/** A step taken before the form opened, shown done; Back from the first step returns to it. */
	lead?: StepperStep & { onBack: () => void };
	/** The open step's fields. */
	children: ReactNode;
}) {
	const { stepIndex, lastStep, writes } = form;
	const shown = lead ? [lead, ...steps] : steps;
	const offset = lead ? 1 : 0;
	const back = stepIndex > 0 ? form.back : lead?.onBack;

	if (writes.phase !== "idle") {
		return (
			<div className="flex flex-col gap-8">
				<Stepper steps={shown} current={shown.length - 1} />
				{writes.phase === "done" && result ? (
					result
				) : (
					<WriteRun
						title={runTitle}
						phase={writes.phase}
						items={writes.steps.map(({ write, status }) => ({
							id: write.id,
							label: write.label,
							status,
						}))}
						doneCount={writes.doneCount}
						error={writes.error}
						onRetry={() => void writes.retry()}
						onEdit={writes.reset}
					/>
				)}
			</div>
		);
	}

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.next();
			}}
			className="flex flex-col gap-8"
		>
			<Stepper steps={shown} current={stepIndex + offset} />

			{children}

			<StickyFooter>
				<Button type="button" variant="outline" size="lg" onClick={onCancel}>
					Cancel
				</Button>
				{back && (
					<Button type="button" variant="outline" size="lg" onClick={back}>
						Back
					</Button>
				)}
				{/* The second click of a double-click on Next lands on the final submit; `detail` counts clicks. */}
				<Button
					key={lastStep ? "finish" : "next"}
					type="submit"
					variant="cta"
					size="lg"
					disabled={lastStep && finishDisabled}
					onClick={(e) => {
						if (e.detail > 1) e.preventDefault();
					}}
				>
					{lastStep ? finishLabel : "Next"}
				</Button>
			</StickyFooter>
		</form>
	);
}
