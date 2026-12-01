import type { components } from "@/api/types.gen";
import { DetailEmpty } from "@/shared/DetailCard";
import { ReferringRows } from "@/shared/ReferringRows";
import { referenceKinds } from "@/shared/referringKinds";

type Reference = components["schemas"]["referenceItem"];

/** Rows pointing at a resource, by kind, each once with how it points at it. */
export function ReferencesList({
	items,
	empty,
}: {
	items: readonly Reference[] | null | undefined;
	empty: string;
}) {
	const kinds = referenceKinds(items);
	if (kinds.length === 0) return <DetailEmpty>{empty}</DetailEmpty>;
	return <ReferringRows kinds={kinds} />;
}
