import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const LINK = "min-w-0 truncate text-foreground hover:underline";

/**
 * A row's name linked to its page, by the kind references and reached-by
 * name it with; a kind without a page renders as text.
 */
export function ResourceLink({
	kind,
	id,
	name,
	children,
	newTab = false,
}: {
	kind: string;
	id: string;
	name: string;
	children: ReactNode;
	/** Opens in a new tab, so the view linking it stays as it is. */
	newTab?: boolean;
}) {
	const params = { name };
	const target = newTab ? "_blank" : undefined;
	switch (kind) {
		case "key":
			return (
				<Link to="/keys/$name" params={params} className={LINK} target={target}>
					{children}
				</Link>
			);
		case "service-account":
			return (
				<Link
					to="/service-accounts/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "account":
			return (
				<Link
					to="/accounts/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "host-key":
			return (
				<Link
					to="/host-keys/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "pool":
			return (
				<Link
					to="/pools/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "policy":
			return (
				<Link
					to="/policies/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "budget":
			return (
				<Link
					to="/policies/budgets/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "rate-limit":
			return (
				<Link
					to="/policies/rate-limits/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "policy-binding":
			return (
				<Link
					to="/policy-bindings/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "team":
			return (
				<Link
					to="/teams/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "project":
			return (
				<Link
					to="/projects/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "group":
			return (
				<Link
					to="/groups/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "role":
			return (
				<Link
					to="/roles/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "role-binding":
			return (
				<Link
					to="/role-bindings/$name"
					params={params}
					className={LINK}
					target={target}
				>
					{children}
				</Link>
			);
		case "user":
			return (
				<Link to="/users/$id" params={{ id }} className={LINK} target={target}>
					{children}
				</Link>
			);
		default:
			return (
				<span className="min-w-0 truncate text-foreground">{children}</span>
			);
	}
}
