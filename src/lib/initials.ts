/** Up to two letters for an avatar: the first letters of two words, else the name's first two. "Wyolet Relay" → "WR". */
export function initials(name: string): string {
	const words = name
		.trim()
		.split(/[\s_-]+/)
		.filter(Boolean);
	const letters =
		words.length > 1
			? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`
			: (words[0] ?? "").slice(0, 2);
	return letters.toUpperCase();
}
