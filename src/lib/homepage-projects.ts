// The Svelte prerender reads Markdown independently of Astro’s collection schema.
export const homepageSlugs = ['lala', 'ps5-agent-remote'] as const;

type HomepageProject = {
  featured?: boolean;
  archived?: boolean;
  verified?: string | Date;
  repoUrl?: string;
  releaseUrl?: string;
  liveUrl?: string;
};

export function requireHomepageProject<T extends HomepageProject>(slug: string, project: T | undefined): T {
  if (!project?.featured || project.archived) throw new Error('Missing active featured project: ' + slug);
  const date = project.verified;
  const valid = date instanceof Date ? Number.isFinite(date.getTime())
    : typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
  if (!valid) throw new Error('Missing or invalid verification date for ' + slug);
  if (!project.repoUrl || !project.releaseUrl || (slug === 'lala' && !project.liveUrl))
    throw new Error('Missing project links for ' + slug);
  return project;
}
