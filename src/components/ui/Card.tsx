import { useId, type ReactNode } from 'react';
import { cn } from './cn';
import { useInfoToggle } from './InfoButton';
import { useCollapsed } from './useCollapsed';

interface CardProps {
  title?: ReactNode;
  /** Always-visible line under the title — use only for real content, not explanations. */
  description?: ReactNode;
  /** Help text behind an (i) button next to the title. */
  info?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Remove body padding (e.g. for edge-to-edge tables). */
  flush?: boolean;
  /**
   * Makes the section collapsible: tapping the title hides or shows it. `id` names the section
   * so the choice is remembered in this browser. Collapsed sections hide body, actions and
   * description (their content is unmounted).
   */
  collapsible?: { id: string; defaultCollapsed?: boolean };
}

export function Card(props: CardProps) {
  return props.collapsible ? (
    <CollapsibleCard {...props} collapsible={props.collapsible} />
  ) : (
    <CardFrame {...props} collapsed={false} />
  );
}

function CollapsibleCard(
  props: CardProps & { collapsible: { id: string; defaultCollapsed?: boolean } },
) {
  const { collapsed, toggle } = useCollapsed(
    props.collapsible.id,
    props.collapsible.defaultCollapsed,
  );
  return <CardFrame {...props} collapsed={collapsed} onToggle={toggle} />;
}

function Chevron({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
      className={cn(
        'h-4 w-4 shrink-0 text-slate-400 transition-transform',
        collapsed && '-rotate-90',
      )}
    >
      <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
    </svg>
  );
}

function CardFrame({
  title,
  description,
  info,
  actions,
  children,
  className,
  flush,
  collapsed,
  onToggle,
}: CardProps & { collapsed: boolean; onToggle?: () => void }) {
  const infoToggle = useInfoToggle(info);
  const bodyId = useId();
  const heading = title && (
    <h2 className="text-base font-semibold text-slate-900">
      {onToggle ? (
        // The whole title is the toggle (a big touch target); the (i) button stays separate.
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          className="-mx-1 inline-flex min-h-8 items-center gap-1.5 rounded px-1 text-left hover:text-slate-700"
        >
          <Chevron collapsed={collapsed} />
          {title}
        </button>
      ) : (
        title
      )}
    </h2>
  );

  return (
    <section
      className={cn(
        'overflow-hidden rounded-lg border border-slate-200 bg-surface shadow-sm',
        className,
      )}
    >
      {(title || actions) && (
        <header
          className={cn(
            'flex flex-wrap items-start justify-between gap-3 px-3 py-3 sm:px-4',
            !collapsed && 'border-b border-slate-200',
          )}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {heading}
              {infoToggle.button}
            </div>
            {infoToggle.panel}
            {description && !collapsed && (
              <div className="mt-0.5 text-sm text-slate-500">{description}</div>
            )}
          </div>
          {actions && !collapsed && (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      {!collapsed && (
        <div id={bodyId} className={flush ? undefined : 'p-3 sm:p-4'}>
          {children}
        </div>
      )}
    </section>
  );
}
