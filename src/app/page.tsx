import { getBlogFeed, getProjects } from '@/lib/content';
import { getContributions } from '@/lib/contributions';
import { siteConfig } from '@/lib/config';
import { getBooks } from '@/lib/content';
import { selectedWork } from '@/lib/profile';
import { Activity } from '@/components/activity';
import { Bookshelf } from '@/components/bookshelf';
import { BookRows } from '@/components/book-rows';
import { SocialIcon } from '@/components/social-icons';
import { Button, LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

const workNote: Record<string, string> = {
  'Onboarding Agent': 'Multi-agent orchestrator, 2026',
  Gamma: 'AI proposal engine, 2026',
  Notisphere: 'Medical recall platform, 2025\u2060–\u206026',
  CRIA: 'Change-request impact analyzer, 2025',
  TeamAssign: 'JWT auth and role-based access, 2023',
};

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default async function Home() {
  const books = getBooks();
  const feed = getBlogFeed().slice(0, 5);
  const projects = getProjects();
  const activity = await getContributions('SiddharthChillale');

  return (
    <>
      <div className="max-w-[36em]">
        <p className="mb-4">
          Senior software engineer. I build AI and agentic systems &mdash; entity resolution, LLM
          evaluation, document intelligence &mdash; on cloud infrastructure that holds up in production.
        </p>
        <p className="mb-4">
          You can reach out to me on{' '}
          <a href={siteConfig.twitter} className="ilink" {...ext}>
            x
          </a>
          ,{' '}
          <a href={siteConfig.linkedin} className="ilink" {...ext}>
            linkedin
          </a>
          , or{' '}
          <a href={`mailto:${siteConfig.email}`} className="ilink">
            email
          </a>
          . See more of my work on{' '}
          <a href={siteConfig.github} className="ilink" {...ext}>
            github
          </a>
          .
        </p>
        <div className="mt-[22px] flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <Button href={`mailto:${siteConfig.email}`} icon={<SocialIcon name="email" className="size-[15px]" />}>
            Email me
          </Button>
          <Button
            href="/docs/siddharth-chillale-resume.pdf"
            icon={<SocialIcon name="resume" className="size-[15px]" />}
          >
            R&eacute;sum&eacute;
          </Button>
        </div>
      </div>

      {activity && (
        <Section
          title="Activity"
          note={<span className="font-sans">{activity.total.toLocaleString('en-US')} contributions</span>}
          className="mt-14"
        >
          <div className="mt-2.5">
            <Activity data={activity} />
          </div>
        </Section>
      )}

      <Section title="Work" note={<LabelLink href="/me">View all &rarr;</LabelLink>}>
        <Rows>
          {selectedWork.map((w) => (
            <Row key={w.title} name={w.title} meta={workNote[w.title] ?? w.when} />
          ))}
        </Rows>
      </Section>

      <Section title="Projects" note={<LabelLink href="/projects">View all &rarr;</LabelLink>}>
        <Rows>
          {projects.map((p) => (
            <Row
              key={p.slug}
              name={p.title}
              href={`/projects/${p.slug}`}
              meta={new Date(p.date).getFullYear()}
            />
          ))}
        </Rows>
      </Section>

      <Section title="Writing" note={<LabelLink href="/blog">All posts &rarr;</LabelLink>}>
        <Rows>
          {feed.map((item) => {
            const href =
              item.type === 'series' ? `/blog/series/${item.series.slug}` : `/blog/${item.post.slug}`;
            const title = item.type === 'series' ? item.series.title : item.post.title;
            return (
              <Row
                key={href}
                name={title}
                href={href}
                nowrap
                meta={new Date(item.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              />
            );
          })}
        </Rows>
      </Section>

      <Section title="On the shelf" note={<LabelLink href="/reading">Reading &rarr;</LabelLink>}>
        <Bookshelf books={books} />
        <BookRows books={books.slice(0, 3)} />
        {books.length > 3 && (
          <p className="mt-3">
            <LabelLink href="/reading">More books &rarr;</LabelLink>
          </p>
        )}
      </Section>
    </>
  );
}
