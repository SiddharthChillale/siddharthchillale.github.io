import Link from 'next/link';
import { Chrome } from 'lucide-react';
import type { Project, ProjectLink, ProjectMeta } from '@/lib/content';
import { LINK_KINDS } from '@/lib/content-schema';
import { normaliseTitle, splitDecisions, splitSections } from '@/lib/sections';
import { MDXContent } from '@/components/mdx-content';
import { Figure, Video } from '@/components/media';
import { SocialIcon } from '@/components/social-icons';
import { Button, Masthead, Section, label, LabelLink, posterTitle } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

/**
 * A project is a case study: what it is, where to see it, how it works, what
 * it cost and what it taught. The body is split on its `## ` headings and each
 * becomes a labelled section, so a project reads as a sequence of answers
 * rather than as one long article. `Tradeoffs` is set as a numbered list of
 * decisions.
 */

const LINK_TEXT: Record<(typeof LINK_KINDS)[number], string> = {
  repo: 'Source code',
  live: 'Live site',
  video: 'Watch the demo',
  paper: 'Paper',
  writeup: 'Write-up',
};

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** Destinations whose logo says where the link goes, so it needs no words. */
const LINK_ICONS: Record<string, { name: string; icon: React.ReactNode }> = {
  'github.com': { name: 'Source code on GitHub', icon: <SocialIcon name="github" /> },
  'chromewebstore.google.com': {
    name: 'Chrome Web Store',
    icon: <Chrome aria-hidden="true" className="size-5 text-[var(--i-li)]" />,
  },
};

function LinkButton({ link }: { link: ProjectLink }) {
  const logo = LINK_ICONS[hostOf(link.url)];
  if (logo) {
    return (
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={link.label ?? logo.name}
        title={link.label ?? logo.name}
        className="inline-flex size-8 items-center justify-center rounded-[2px] transition-colors hover:bg-[rgba(var(--tint),0.14)]"
      >
        {logo.icon}
      </a>
    );
  }
  return (
    <Button href={link.url}>
      {link.label ?? LINK_TEXT[link.kind]}{' '}
      <span className="text-muted-foreground">{hostOf(link.url)} &#8599;</span>
    </Button>
  );
}

function Decisions({ body, dir }: { body: string; dir: string }) {
  const { lead, items } = splitDecisions(body);
  return (
    <>
      {lead && <MDXContent source={lead} dir={dir} />}
      <ol className={cn(lead && 'mt-6')}>
        {items.map((item, i) => (
          <li
            key={item.title}
            className="grid grid-cols-[1.75rem_1fr] gap-x-3 border-t border-border py-5 first:border-t-0 first:pt-0"
          >
            <span className={cn(label, 'pt-1 tabular-nums text-muted-foreground')}>{i + 1}.</span>
            <div className="min-w-0">
              <h3 className="text-[1.05rem] font-medium leading-snug text-balance">{item.title}</h3>
              {item.body && (
                <div className="mt-2">
                  <MDXContent source={item.body} dir={dir} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export function ProjectLayout({
  project,
  neighbours,
}: {
  project: Project;
  neighbours: { previous: ProjectMeta | null; next: ProjectMeta | null };
}) {
  const { intro, sections } = splitSections(project.content);
  const year = new Date(project.date).getFullYear();
  const tradeoffs = normaliseTitle('Tradeoffs');
  const { video, cover } = project;
  const dir = `projects/${project.slug}`;

  return (
    <article className="pb-10">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href="/projects">&larr; Projects</LabelLink>
            <span className="tabular-nums">{year}</span>
          </div>
        }
      >
        <h1 className={posterTitle}>{project.title}</h1>
        <p className="mt-4 max-w-[36em] text-[1.375rem] leading-[1.4] text-muted-foreground">
          {project.summary}
        </p>
        {project.links.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-3">
            {project.links.map((link) => (
              <li key={link.url}>
                <LinkButton link={link} />
              </li>
            ))}
          </ul>
        )}
      </Masthead>

      {(video || cover) && (
        <div className="mt-8">
          {video ? (
            <Video
              src={video.src}
              youtube={video.youtube}
              poster={video.poster ?? cover?.image}
              caption={video.caption ?? cover?.caption}
              title={`${project.title}: demo`}
              className="my-0"
              eager
            />
          ) : (
            cover && (
              <Figure
                src={cover.image}
                alt={cover.alt}
                caption={cover.caption}
                className="my-0"
                eager
              />
            )
          )}
        </div>
      )}

      {intro && (
        <div className="mt-10">
          <MDXContent source={intro} lead dir={dir} />
        </div>
      )}

      {sections.map((section) => (
        <Section key={section.id} id={section.id} title={section.title}>
          <div className="mt-3">
            {normaliseTitle(section.title) === tradeoffs ? (
              <Decisions body={section.body} dir={dir} />
            ) : (
              <MDXContent source={section.body} dir={dir} />
            )}
          </div>
        </Section>
      ))}

      <footer className="mt-16 border-t border-border pt-5">
        <nav aria-label="More projects" className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          {neighbours.previous ? (
            <Link href={`/projects/${neighbours.previous.slug}`} className="group block">
              <span className={cn(label, 'text-muted-foreground')}>&larr; previous</span>
              <span className="mt-1 block font-serif text-[1.35rem] leading-tight group-hover:underline group-hover:decoration-pop">
                {neighbours.previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {neighbours.next && (
            <Link href={`/projects/${neighbours.next.slug}`} className="group block sm:text-right">
              <span className={cn(label, 'text-muted-foreground')}>next &rarr;</span>
              <span className="mt-1 block font-serif text-[1.35rem] leading-tight group-hover:underline group-hover:decoration-pop">
                {neighbours.next.title}
              </span>
            </Link>
          )}
        </nav>
        <LabelLink href="/projects" className="mt-8">
          &larr; all projects
        </LabelLink>
      </footer>
    </article>
  );
}
