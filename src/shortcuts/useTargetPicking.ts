import { useNavigate } from "@tanstack/react-router";
import type { ShortcutTargetKind } from "@/shortcuts/registry";
import type { TargetPicking } from "@/shortcuts/TargetStep";

/** The shortcut routes that can start by picking their target. */
type PickingRoute = "/access/set" | "/limits/add";

/**
 * Picking for a shortcut route opened with `pick` (from the dashboard) or with
 * no target: the pick lives in the URL, so Back and reload keep it.
 */
export function useTargetPicking(
	route: PickingRoute,
	search: { pick?: boolean; targetKind?: ShortcutTargetKind; id?: string },
): TargetPicking | undefined {
	const navigate = useNavigate();
	if (!search.pick && search.targetKind && search.id) return undefined;
	return {
		pick: (targetKind, id) =>
			void navigate({ to: route, search: { pick: true, targetKind, id } }),
		repick: (targetKind) =>
			void navigate({ to: route, search: { pick: true, targetKind } }),
		cancel: () => void navigate({ to: "/" }),
	};
}
