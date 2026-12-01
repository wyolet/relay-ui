import type { ReactNode } from "react";

/**
 * A detail page's body: the cards on the left, a fixed-width rail of who owns
 * the row and who it touches on the right. The rail stacks under the cards
 * below `xl`.
 */
export function DetailWithRail({
	rail,
	children,
}: {
	rail: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="grid grid-cols-1 gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
			<div className="flex min-w-0 flex-col gap-5">{children}</div>
			<aside className="flex min-w-0 flex-col divide-y divide-rule xl:border-l xl:border-rule xl:pl-6">
				{rail}
			</aside>
		</div>
	);
}

/** One rail section: a small heading with an optional count and action, then its entries. */
export function RailSection({
	title,
	count,
	action,
	children,
}: {
	title: string;
	count?: number;
	/** A quiet link at the heading's end, such as "New project". */
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="grid gap-1.5 py-4 first:pt-0 last:pb-0">
			<header className="flex items-baseline justify-between gap-2">
				<h2 className="flex items-baseline gap-1.5 text-foot font-medium text-ink-3">
					{title}
					{count !== undefined && <span className="tabular-nums">{count}</span>}
				</h2>
				{action}
			</header>
			{children}
		</section>
	);
}

/** The rail's list of entries. */
export function RailList({ children }: { children: ReactNode }) {
	return <ul className="grid">{children}</ul>;
}

/** A rail entry: a mark, the name, and one quiet line under it. */
export function RailEntry({
	mark,
	sub,
	children,
}: {
	mark: ReactNode;
	sub?: ReactNode;
	children: ReactNode;
}) {
	return (
		<li className="flex min-w-0 items-center gap-2.5 py-1.5">
			{mark}
			<div className="grid min-w-0">
				<span className="grid min-w-0 text-label">{children}</span>
				{sub && <span className="truncate text-meta text-ink-3">{sub}</span>}
			</div>
		</li>
	);
}

/** A rail section's line when it has no entries. */
export function RailEmpty({ children }: { children: ReactNode }) {
	return <p className="text-meta text-ink-3">{children}</p>;
}
