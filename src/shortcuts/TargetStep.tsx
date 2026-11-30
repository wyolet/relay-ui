import { Bot, Boxes, type LucideIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceCards } from "@/shared/ChoiceCards";
import { StickyFooter } from "@/shared/FormFooter";
import { ScopeSelect } from "@/shared/OwnerCards";
import { Stepper, type StepperStep } from "@/shared/Stepper";
import type { ShortcutTargetKind } from "@/shortcuts/registry";
import { useTargetPick } from "@/shortcuts/useTargetPick";

/** The step a shortcut form opened without a target starts with. */
export const TARGET_STEP: StepperStep = { id: "for", label: "For" };

const KIND_CARDS: readonly {
	kind: ShortcutTargetKind;
	title: string;
	icon: LucideIcon;
	description: string;
}[] = [
	{
		kind: "team",
		title: "Team",
		icon: Users,
		description: "Every request made under the team.",
	},
	{
		kind: "project",
		title: "Project",
		icon: Boxes,
		description: "Every request made under the project.",
	},
	{
		kind: "serviceaccount",
		title: "Agent",
		icon: Bot,
		description: "One agent's requests.",
	},
];

/** Who the form is for: a team, project or agent, then which one. */
export function TargetStep({
	steps,
	initialKind,
	onPick,
	onCancel,
}: {
	/** The form's own steps, shown after this one. */
	steps: readonly StepperStep[];
	initialKind: ShortcutTargetKind | undefined;
	onPick: (kind: ShortcutTargetKind, id: string) => void;
	onCancel: () => void;
}) {
	const pick = useTargetPick(initialKind);
	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				pick.submit(onPick);
			}}
			className="flex flex-col gap-8"
		>
			<Stepper steps={[TARGET_STEP, ...steps]} current={0} />
			<div className="flex flex-col gap-3">
				<ChoiceCards
					label="For"
					options={KIND_CARDS.map((c) => {
						const unavailable = pick.unavailable(c.kind);
						return {
							value: c.kind,
							title: c.title,
							icon: c.icon,
							description: c.description,
							...(unavailable ? { unavailable } : {}),
						};
					})}
					value={pick.kind}
					onChange={pick.pickKind}
				/>
				<ScopeSelect
					key={pick.kind}
					label={`Which ${pick.noun}`}
					placeholder={`Pick a ${pick.noun}…`}
					options={pick.options}
					value={pick.id}
					onChange={pick.pickId}
					error={pick.error}
				/>
			</div>
			<StickyFooter>
				<Button type="button" variant="outline" size="lg" onClick={onCancel}>
					Cancel
				</Button>
				<Button type="submit" variant="cta" size="lg">
					Next
				</Button>
			</StickyFooter>
		</form>
	);
}

/** A shortcut form opened from the dashboard: it starts by picking its target and leads back there. */
export interface TargetPicking {
	pick: (kind: ShortcutTargetKind, id: string) => void;
	/** Back to the For step, keeping the kind. */
	repick: (kind: ShortcutTargetKind) => void;
	cancel: () => void;
}
