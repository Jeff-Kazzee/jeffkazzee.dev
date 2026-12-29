import source from '../../../../src/data/prompts.md?raw';

export const prerender = true;

export function GET() {
	return new Response(source, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
