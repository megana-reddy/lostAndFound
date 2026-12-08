/**
 * Reusable semantic heading group for top-of-page introductions.
 */
export default function PageHeader({ eyebrow, title, subtitle }) {
  return (
    <hgroup className="space-y-2 border-b border-slate-800 pb-6">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
      {subtitle && <p className="max-w-3xl text-base text-slate-300">{subtitle}</p>}
    </hgroup>
  );
}
