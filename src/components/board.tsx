import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { cn } from '../lib/utils';

interface SectionHeadingProps {
  title: string;
  meta?: ReactNode;
  href?: string;
  actionLabel?: string;
  className?: string;
  as?: 'h1' | 'h2';
}

export function SectionHeading({ title, meta, href, actionLabel = 'See all', className, as: Tag = 'h2' }: SectionHeadingProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4 border-b border-rule pb-2', className)}>
      <Tag className={cn(
        'font-display font-semibold uppercase leading-none tracking-[0.02em] text-foreground',
        Tag === 'h1' ? 'text-[32px] md:text-[40px]' : 'text-[22px] md:text-2xl',
      )}>
        {title}
      </Tag>
      <div className="flex shrink-0 items-center gap-3">
        {meta && <span className="board-label tabular-nums">{meta}</span>}
        {href && (
          <Link
            href={href}
            className="board-label -my-3 flex min-h-11 items-center text-foreground underline-offset-4 hover:underline"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

export function BoardColumns({ showAlbum = true, showIndex = true, className }: { showAlbum?: boolean; showIndex?: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('flex items-center gap-3 border-b border-rule px-2 pb-2 pt-1', className)}
    >
      {showIndex && <span className="board-label w-6 text-center sm:w-8">#</span>}
      <span className="board-label flex-1">Title</span>
      {showAlbum && <span className="board-label hidden w-[30%] md:block">Album</span>}
      <span className="board-label w-11 text-right sm:w-[4.5rem]">Time</span>
      <span className="w-11 sm:w-[5.5rem]" />
    </div>
  );
}

interface Segment {
  label: string;
  value: ReactNode;
}

export function Segments({ items, className }: { items: Segment[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <dl
      className={cn('grid divide-x divide-rule border-y border-rule', className)}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(item => (
        <div key={item.label} className="min-w-0 px-2 py-2.5 text-center first:pl-0 last:pr-0">
          <dt className="board-label">{item.label}</dt>
          <dd className="mt-1 truncate font-display text-xl font-semibold uppercase leading-none text-foreground">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type ChipTone = 'signal' | 'solid' | 'outline';

export function Chip({ tone = 'outline', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[3px] px-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em]',
        tone === 'signal' && 'bg-signal text-signal-foreground',
        tone === 'solid' && 'bg-foreground text-background',
        tone === 'outline' && 'border border-rule text-muted-foreground',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PlayingBars({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={cn('flex h-4 items-end justify-center gap-[3px]', className)} aria-hidden>
      {[0, 0.2, 0.4].map(delay => (
        <span
          key={delay}
          className={cn('w-[3px] bg-signal', active ? 'animate-[pulse-bars_1s_ease-in-out_infinite]' : 'h-1.5')}
          style={active ? { animationDelay: `${delay}s` } : undefined}
        />
      ))}
    </span>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border-y border-dashed border-rule px-1 py-10">
      <p className="font-display text-2xl font-semibold uppercase leading-none text-foreground">{title}</p>
      {body && <p className="max-w-[46ch] text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}
