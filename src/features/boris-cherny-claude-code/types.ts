/** One of Boris's twelve posts, with my example, warnings and sources. */
export interface Idea {
	n: number;
	/** Numbers this one connects to. Drawn as lines on the star chart. */
	related: number[];
	slug: string;
	short: string;
	title: string;
	post: string;
	quote: string;
	lead?: boolean;
	/** What goes wrong at the restaurant. Opens the section, above Boris's balloon. */
	problem: string;
	boris: string[];
	why?: string[];
	/** Counts out of 100, drawn as dots. The Markdown twin prints them as a list. */
	tally?: { count: number; text: string }[];
	figure?: 'cloud' | 'verify' | 'improve';
	example: Example;
	wrong: string[];
	anywhere?: { text?: string; prompt?: string; needs?: string };
	docs: { label: string; url: string }[];
}

export interface Example {
	title: string;
	compare?: { label: string; text: string; needs?: string }[];
	files?: { name: string; text: string }[];
	tiers?: { risk: string; what: string; who: string }[];
	ladder?: { text: string; needs?: string }[];
	prompt?: string[];
	body?: string[];
	/** Text that follows the example file. */
	after?: string[];
	needs?: string;
	code?: { label: string; text: string };
}

export type Names = Record<number, Idea>;
