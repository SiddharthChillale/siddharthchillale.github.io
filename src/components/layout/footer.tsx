import { siteConfig } from '@/lib/config';
import { SocialIcon, type SocialIconName } from '@/components/social-icons';

export interface Social {
  key: SocialIconName;
  label: string;
  handle: string;
  href: string;
  external: boolean;
}

/** Where to find me. The footer and the Me page both read this list. */
export const socials: Social[] = [
  { key: 'github', label: 'GitHub', handle: '@SiddharthChillale', href: siteConfig.github, external: true },
  { key: 'x', label: 'X', handle: '@TheLongRaven', href: siteConfig.twitter, external: true },
  { key: 'linkedin', label: 'LinkedIn', handle: 'schillal', href: siteConfig.linkedin, external: true },
  { key: 'email', label: 'Email', handle: siteConfig.email, href: `mailto:${siteConfig.email}`, external: false },
];

export function Footer() {
  return (
    <footer className="mt-[70px]">
      <ul className="mb-3.5 flex flex-wrap gap-x-[22px] gap-y-1.5 font-mono text-xs">
        {socials.map((s) => (
          <li key={s.key}>
            <a
              href={s.href}
              {...(s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="group inline-flex items-center gap-2 py-1.5"
            >
              <SocialIcon name={s.key} />
              <span className="decoration-dotted underline-offset-4 group-hover:underline">
                {s.key === 'email' ? s.handle : s.label.toLowerCase()}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">
        Set in Inter, Newsreader and Geist Mono. The ferns and the mountains are made of text
        characters.
      </p>
    </footer>
  );
}
