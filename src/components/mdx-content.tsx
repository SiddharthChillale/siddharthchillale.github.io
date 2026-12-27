import * as React from 'react';
import { MDXRemote, MDXRemoteProps } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypePrettyCode from 'rehype-pretty-code';
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Caption, Figure, Video } from '@/components/media';
import { Diagram } from '@/components/diagram';
import { loadDiagram } from '@/lib/diagram';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * A markdown image. Its title (`![alt](src "title")`) becomes the caption, so
 * `alt` stays what a screen reader hears and the caption what a sighted reader
 * sees. Without a title it is a bare image.
 */
function Img({ alt, title, src }: React.ImgHTMLAttributes<HTMLImageElement>) {
  return <Figure src={typeof src === 'string' ? src : ''} alt={alt ?? ''} caption={title} />;
}

export function MDXContent({
  source,
  lead = false,
  dir,
}: {
  source: string;
  /** The entry's folder under src/content, where its diagrams live. */
  dir?: string;
  /** Set the opening paragraph as the lede, for posts whose summary is it. */
  lead?: boolean;
}) {
  // Serif body and headings, sans subheads, one hairline-framed code block.
  const components: MDXRemoteProps['components'] = {
    // h1 and h2 are serif and set in size, h3 and below sans and set in weight.
    // The page title above (serif, 2.75rem) stays the largest thing on the page.
    h1: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h1
        className={cn('mt-14 scroll-m-20 text-[2.25rem] font-normal leading-[1.1] first:mt-0', className)}
        {...props}
      />
    ),
    h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h2
        className={cn('mt-12 scroll-m-20 text-[1.875rem] font-light leading-[1.3] first:mt-0', className)}
        {...props}
      />
    ),
    h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h3
        className={cn('mt-9 scroll-m-20 font-sans text-[1.35rem] font-bold leading-snug first:mt-0', className)}
        {...props}
      />
    ),
    h4: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h4
        className={cn('mt-7 scroll-m-20 font-sans text-[1.15rem] font-bold leading-snug first:mt-0', className)}
        {...props}
      />
    ),
    h5: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h5
        className={cn('mt-6 scroll-m-20 font-sans text-base font-bold leading-snug text-muted-foreground first:mt-0', className)}
        {...props}
      />
    ),
    h6: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h6
        className={cn('mt-6 scroll-m-20 font-sans text-base font-normal italic leading-snug text-muted-foreground first:mt-0', className)}
        {...props}
      />
    ),
    p: ({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => {
      // Markdown wraps a lone image in a paragraph. A <figure> is not allowed
      // inside <p>, so a paragraph of only media becomes a <div>.
      const parts = React.Children.toArray(children).filter(
        (c) => !(typeof c === 'string' && c.trim() === ''),
      );
      const isMedia = (c: React.ReactNode) =>
        React.isValidElement(c) && (c.type === Img || c.type === Figure || c.type === Video);
      const onlyMedia = parts.length > 0 && parts.every(isMedia);
      if (onlyMedia) return <div className="my-10 flex flex-col gap-10 [&>figure]:my-0">{children}</div>;
      // Text and an image in one paragraph (an image on the line after a
      // sentence, with no blank line between). A <figure> cannot sit inside a
      // <p>, which React rejects at hydration, so the paragraph becomes a <div>
      // and the picture is spaced like any other.
      if (parts.some(isMedia)) {
        return (
          <div className="text-[length:var(--text-prose)] leading-[1.5] [&:not(:first-child)]:mt-5 [&>figure]:my-8">
            {children}
          </div>
        );
      }
      return (
        <p
          className={cn('text-[length:var(--text-prose)] leading-[1.5] [&:not(:first-child)]:mt-5', className)}
          {...props}
        >
          {children}
        </p>
      );
    },
    a: ({ className, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a
        className={cn(
          'underline decoration-pop decoration-1 underline-offset-[3px] hover:decoration-2',
          className
        )}
        {...props}
      />
    ),
    strong: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <strong className={cn('font-semibold', className)} {...props} />
    ),
    ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
      <ul
        className={cn('my-5 ml-5 list-disc text-[length:var(--text-prose)] leading-[1.5] marker:text-muted-foreground', className)}
        {...props}
      />
    ),
    ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
      <ol
        className={cn('my-5 ml-5 list-decimal text-[length:var(--text-prose)] leading-[1.5] marker:font-sans marker:text-muted-foreground', className)}
        {...props}
      />
    ),
    li: ({ className, ...props }: React.HTMLAttributes<HTMLLIElement>) => (
      <li className={cn('mt-1.5 pl-1 [&>ol]:my-1.5 [&>ul]:my-1.5', className)} {...props} />
    ),
    blockquote: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <blockquote
        className={cn(
          'my-8 border-l border-pop pl-5 font-serif text-[1.4rem] italic leading-snug [&_p]:text-[inherit] [&_p]:leading-[inherit]',
          className
        )}
        {...props}
      />
    ),
    hr: ({ className, ...props }: React.HTMLAttributes<HTMLHRElement>) => (
      <hr className={cn('my-12 border-t border-border', className)} {...props} />
    ),
    img: Img,
    Figure,
    Video,
    table: ({ className, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
      <div className="my-8 overflow-x-auto">
        <table className={cn('w-full border-collapse text-left text-[17px]', className)} {...props} />
      </div>
    ),
    th: ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
      <th
        className={cn(
          'border-b border-border pb-2 pr-4 font-sans text-xs font-normal text-muted-foreground',
          className
        )}
        {...props}
      />
    ),
    td: ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
      <td className={cn('border-b border-border py-2.5 pr-4 align-top', className)} {...props} />
    ),
    code: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <code
        className={cn(
          // Inline code only: inside a highlighted block the <pre> owns the look.
          'relative bg-muted px-[0.3rem] py-[0.15rem] font-mono text-[0.875em] [pre_&]:bg-transparent [pre_&]:p-0 [pre_&]:text-[inherit]',
          className
        )}
        {...props}
      />
    ),
    Caption,
    Diagram: ({ name }: { name: string }) => {
      if (!dir) throw new Error(`<Diagram name="${name}" /> is only supported in blog posts and projects`);
      return <Diagram spec={loadDiagram(dir, name)} />;
    },
    Callout: ({ children, type = 'default' }: { children: React.ReactNode; type?: 'default' | 'warning' | 'danger' }) => {
      const marks = { default: 'Note', warning: 'Warning', danger: 'Danger' };
      return (
        <aside className="my-8 border-l border-pop bg-muted px-5 py-4">
          <p className="font-sans text-xs text-muted-foreground">
            {marks[type]}
          </p>
          <div className="mt-2 text-[17px] leading-relaxed">{children}</div>
        </aside>
      );
    },
  };

  const options: MDXRemoteProps['options'] = {
    mdxOptions: {
      remarkPlugins: [remarkGfm],
      rehypePlugins: [
        rehypeSlug,
        [
          rehypePrettyCode as any,
          {
            // Paper-coloured in the light theme, the dark one in the dark
            // theme: the block takes its ground from the page (globals.css)
            // and the theme supplies only the token colours.
            theme: { light: 'github-light', dark: 'github-dark' },
            keepBackground: false,
            // A fence with no language is still a code block, with the same
            // frame, instead of a bare <pre> that nothing styles.
            defaultLang: { block: 'plaintext' },
            onVisitLine(node: any) {
              if (node.children.length === 0) {
                node.children = [{ type: 'text', value: ' ' }];
              }
            },
            onVisitHighlightedLine(node: any) {
              node.properties.className.push('line--highlighted');
            },
            onVisitHighlightedWord(node: any) {
              node.properties.className = ['word--highlighted'];
            },
          },
        ],
        [
          rehypeAutolinkHeadings,
          {
            properties: {
              className: ['subheading-anchor'],
              ariaLabel: 'Link to section',
            },
          },
        ],
      ],
    },
  };

  return (
    <div
      className={cn(
        // Long URLs would otherwise push a phone-width page sideways.
        'mdx-content break-words',
        lead &&
          '[&>p:first-child]:text-[1.375rem] [&>p:first-child]:leading-[1.5] [&>p:first-child]:text-muted-foreground',
      )}
    >
      <MDXRemote source={source} components={components} options={options} />
    </div>
  );
}
