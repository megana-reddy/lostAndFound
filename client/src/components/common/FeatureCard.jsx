/**
 * Reusable semantic <article> card for workflow stages, feature highlights, or case summaries.
 */
export default function FeatureCard({ icon: Icon, title, description, badge }) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/75 p-5 shadow-sm transition-colors hover:border-slate-700">
      <header className="flex items-center justify-between gap-3">
        {Icon && (
          <figure className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </figure>
        )}
        {badge && (
          <small className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
            {badge}
          </small>
        )}
      </header>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-slate-300">{description}</p>
    </article>
  );
}
