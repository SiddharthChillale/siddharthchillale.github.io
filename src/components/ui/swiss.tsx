import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * The parts every page is made of. The file keeps its old name so the imports
 * in the pages stay valid. The page is one narrow column; a page opens with a
 * mono line, then its title, and everything else is a labelled section of
 * rows: a name, a hairline leader, a grey note.
 */

/** Small sans, for metadata and links. */
export const label = 'font-sans text-xs';

/** A page title: the display serif, upright. */
export const posterTitle =
  'font-serif text-[2.44rem] font-normal leading-[1.1] text-balance sm:text-[2.75rem]';

/** A page opens with a mono line (breadcrumb left, a fact right), then its title. */
export function Masthead({
  meta,
  children,
}: {
  meta: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <header className="pb-2 pt-1">
      <div className={cn(label, 'text-muted-foreground')}>{meta}</div>
      <div className="mt-8">{children}</div>
    </header>
  );
}

/** A labelled section: small grey label on the left, a mono link or note on the right. */
export function Section({
  id,
  title,
  note,
  className,
  children,
}: {
  id?: string;
  title: React.ReactNode;
  note?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn('mt-14 scroll-mt-16 sm:mt-[68px]', className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <h2 className="font-sans text-[13px] font-bold uppercase tracking-[0.06em] text-muted-foreground">{title}</h2>
        {note && <div className={cn(label, 'text-foreground')}>{note}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A mono link with an arrow, for "View all" and the like. */
export function LabelLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const classes = cn(label, 'inline-flex items-center gap-2 hover:text-pop', className);
  if (/^(https?:|mailto:)/.test(href) || /\.(pdf|zip)$/.test(href)) {
    return (
      <a
        href={href}
        className={classes}
        {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

/** The rows of a section. */
export function Rows({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn('m-0 list-none p-0', className)}>{children}</ul>;
}

/**
 * One row: a name, a hairline that fills the gap, a grey note. `sub` is an
 * optional second line under it. Links when given an `href`.
 */
export function Row({
  name,
  href,
  meta,
  sub,
  mono = false,
  nowrap = false,
  external = false,
  thumb,
  action,
}: {
  name: React.ReactNode;
  href?: string;
  meta?: React.ReactNode;
  sub?: React.ReactNode;
  mono?: boolean;
  nowrap?: boolean;
  external?: boolean;
  /** A small portrait image before the name. Decorative: the name says it. */
  thumb?: string;
  /** A button or two under the row, apart from the name's own link. */
  action?: React.ReactNode;
}) {
  const nameClasses = 'min-w-0 flex-initial';
  const nameNode = href ? (
    external || /^(https?:|mailto:)/.test(href) ? (
      <a
        href={href}
        className={cn(nameClasses, 'hover:underline hover:decoration-pop')}
        {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {name}
      </a>
    ) : (
      <Link href={href} className={cn(nameClasses, 'hover:underline hover:decoration-pop')}>
        {name}
      </Link>
    )
  ) : (
    <span className={nameClasses}>{name}</span>
  );
  return (
    <li className={cn(thumb && 'flex items-center gap-3 py-1')}>
      {thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" className="h-16 w-11 shrink-0 border border-border object-cover" />
      )}
      <div className={cn(thumb && 'min-w-0 flex-1')}>
      <div className="flex min-h-9 items-baseline pb-[5px] pt-[7px] text-[17px] leading-[1.35]">
        {nameNode}
        {meta !== undefined && (
          <>
            <span
              aria-hidden="true"
              className="mx-3.5 min-w-3.5 flex-1 -translate-y-1 border-b border-border"
            />
            <span
              className={cn(
                'max-w-[62%] shrink text-right text-muted-foreground',
                mono && 'font-sans text-xs',
                nowrap && 'whitespace-nowrap',
              )}
            >
              {meta}
            </span>
          </>
        )}
      </div>
      {sub && (
        <div className="-mt-[3px] mb-2 max-w-[40em] text-base leading-[1.45] text-muted-foreground">
          {sub}
        </div>
      )}
      {action && <div className="mb-2">{action}</div>}
      </div>
    </li>
  );
}

/** Square-cornered outline button, for the few things worth a button. */
export function Button({
  href,
  icon,
  children,
  className,
}: {
  href: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const classes = cn(
    'inline-flex min-h-8 items-center gap-[7px] rounded-[2px] border border-foreground px-[11px] py-1 font-sans text-xs no-underline transition-colors hover:bg-[rgba(var(--tint),0.14)]',
    className,
  );
  const inner = (
    <>
      {icon}
      <span>{children}</span>
    </>
  );
  if (/^(https?:|mailto:)/.test(href) || /\.(pdf|zip)$/.test(href)) {
    return (
      <a
        href={href}
        className={classes}
        {...(href.startsWith('http') || href.endsWith('.pdf')
          ? { target: '_blank', rel: 'noopener noreferrer' }
          : {})}
      >
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {inner}
    </Link>
  );
}
