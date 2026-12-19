import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllTags } from '@/lib/content';
import { Section } from '@/components/ui/swiss';

export const metadata: Metadata = { title: 'Tags' };

export default function TagsPage() {
  const tags = getAllTags();
  return (
    <>
      <p className="max-w-[36em]">Everything I have written or built, by topic.</p>
      <Section title="Tags" className="mt-10">
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 font-mono text-[13px]">
          {tags.map((tag) => (
            <li key={tag}>
              <Link href={`/tags/${tag}`} className="lowercase hover:text-pop hover:underline">
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
