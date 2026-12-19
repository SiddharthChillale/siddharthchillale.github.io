import Link from 'next/link';
import type { Project, ProjectLink, ProjectMeta } from '@/lib/content';
import { LINK_KINDS } from '@/lib/content-schema';
import { normaliseTitle, splitDecisions, splitSections } from '@/lib/sections';
import { MDXContent } from '@/components/mdx-content';
import { Figure, Video } from '@/components/media';
import { Masthead, Section, label, LabelLink } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

/**
 * A project is a case study: what it is, where to see it, how it works, what
 * it cost and what it taught. The body is split on its `## ` headings and each
 * becomes a numbered row, so a project reads as a sequence of answers rather
 * than as one long article. `Tradeoffs` is set as a list of decisions.
 */

const LINK_TEXT: Record<(typeof LINK_KINDS)[number], string> = {
  repo: 'Source code',
  live: 'Live site',
  video: 'Watch the demo',
  paper: 'Paper',
  writeup: 'Write-up',
};

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

function LinkButton({ link }: { link: ProjectLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        label,
        'group inline-flex items-baseline gap-3 border border-foreground px-4 py-3 transition-colors hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background',
      )}
    >
      <span>{link.label ?? LINK_TEXT[link.kind]}</span>
      <span className="font-normal normal-case tracking-normal text-muted-foreground group-hover:text-inherit">
        {hostOf(link.url)} &#8599;
      </span>
    </a>
  );
}

function Decisions({ body }: { body: string }) {
  const { lead, items } = splitDecisions(body);
  return (
    <>
      {lead && <MDXContent source={lead} />}
      <ol className={cn(lead && 'mt-8')}>
        {items.map((item, i) => (
          <li
            key={item.title}
            className="grid grid-cols-[2.25rem_1fr] gap-x-4 border-t border-foreground py-6 first:border-t-0 first:pt-0 md:grid-cols-[2.75rem_1fr]"
          >
            <span className={cn(label, 'pt-1.5 tabular-nums text-muted-foreground')}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.375rem] font-bold leading-[1.15] tracking-[-0.025em] text-balance">
                {item.title}
              </h3>
              {item.body && (
                <div className="mt-3">
                  <MDXContent source={item.body} />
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

  return (
    <article data-wide className="container-custom pb-24 pt-4">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href="/projects">&larr; Projects</LabelLink>
            <span className={cn(label, 'tabular-nums')}>{year}</span>
          </div>
        }
      >
        <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-balance md:max-w-[11em]">
          {project.title}
        </h1>
        <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-6 md:mt-10 md:grid-cols-12">
          <p className="font-display text-[1.375rem] font-medium leading-[1.3] tracking-[-0.015em] md:col-span-8 md:col-start-5 md:text-[1.625rem]">
            {project.summary}
          </p>
          {project.links.length > 0 && (
            <ul className="flex flex-wrap gap-3 md:col-span-8 md:col-start-5">
              {project.links.map((link) => (
                <li key={link.url}>
                  <LinkButton link={link} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Masthead>

      {(video || cover) && (
        <div className="mt-10 md:mt-14">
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
        <div className="mt-12 grid grid-cols-1 gap-x-6 md:grid-cols-12">
          <div className="md:col-span-8 md:col-start-5">
            <MDXContent source={intro} lead />
          </div>
        </div>
      )}

      {sections.map((section, i) => (
        <Section
          key={section.id}
          id={section.id}
          title={
            <>
              <span className={cn(label, 'w-7 shrink-0 pt-3 tabular-nums text-muted-foreground md:pt-4')}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{section.title}</span>
            </>
          }
        >
          {normaliseTitle(section.title) === tradeoffs ? (
            <Decisions body={section.body} />
          ) : (
            <MDXContent source={section.body} />
          )}
        </Section>
      ))}

      <footer className="mt-24 border-t-[3px] border-foreground pt-5">
        {project.links.length > 0 && (
          <ul className="mb-12 flex flex-wrap gap-3">
            {project.links.map((link) => (
              <li key={link.url}>
                <LinkButton link={link} />
              </li>
            ))}
          </ul>
        )}
        <nav aria-label="More projects" className="grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2">
          {neighbours.previous ? (
            <Link href={`/projects/${neighbours.previous.slug}`} className="group block">
              <span className={label}>&larr; Previous</span>
              <span className="mt-2 block font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-balance underline decoration-transparent decoration-2 underline-offset-[5px] group-hover:decoration-foreground">
                {neighbours.previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {neighbours.next && (
            <Link href={`/projects/${neighbours.next.slug}`} className="group block md:text-right">
              <span className={label}>Next &rarr;</span>
              <span className="mt-2 block font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-balance underline decoration-transparent decoration-2 underline-offset-[5px] group-hover:decoration-foreground">
                {neighbours.next.title}
              </span>
            </Link>
          )}
        </nav>
        <Link
          href="/projects"
          className="mt-14 inline-block font-display text-[1.75rem] font-extrabold tracking-[-0.035em] underline decoration-2 underline-offset-[6px] hover:decoration-[3px] md:text-[2.5rem]"
        >
          &larr; All projects
        </Link>
      </footer>
    </article>
  );
}
