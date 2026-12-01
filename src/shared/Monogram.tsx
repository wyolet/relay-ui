import {
	Bot,
	Building2,
	KeyRound,
	type LucideIcon,
	UserRound,
	Users,
	Wallet,
} from "lucide-react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

export type MonogramKind =
	| "personal"
	| "organization"
	| "team"
	| "project"
	| "user"
	| "group"
	| "serviceaccount"
	| "key"
	| "account";

const SIZE = {
	sm: "size-5 text-[9px]",
	md: "size-8 text-xs",
} as const;

const ICON: Partial<Record<MonogramKind, LucideIcon>> = {
	personal: UserRound,
	organization: Building2,
	group: Users,
	serviceaccount: Bot,
	key: KeyRound,
	account: Wallet,
};

/** A scope's, a person's or a row's mark: initials, an icon where a name says less. People are round. */
export function Monogram({
	kind,
	name,
	size = "md",
}: {
	kind: MonogramKind;
	name: string;
	size?: keyof typeof SIZE;
}) {
	const Icon = ICON[kind];
	return (
		<span
			aria-hidden
			className={cn(
				"flex shrink-0 items-center justify-center bg-sidebar-accent font-semibold tracking-wide text-sidebar-accent-foreground",
				kind === "user"
					? "rounded-full"
					: size === "sm"
						? "rounded"
						: "rounded-md",
				SIZE[size],
			)}
		>
			{Icon ? (
				<Icon className={size === "sm" ? "size-3" : "size-4"} />
			) : (
				initials(name)
			)}
		</span>
	);
}
