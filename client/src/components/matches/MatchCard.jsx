import { Link } from 'react-router-dom';
import { Calendar, MapPin, ShieldCheck, Sparkles, Tag, XCircle } from 'lucide-react';

function formatMatchDate(isoValue) {
  if (!isoValue) {
    return 'Date not specified';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return 'Date not specified';
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function ItemSnapshotPanel({ item, label, accentClass }) {
  if (!item) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        <p className="text-sm text-slate-400">Item snapshot unavailable.</p>
      </section>
    );
  }

  return (
    <section
      aria-label={`${label} summary`}
      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
    >
      <header className="space-y-2">
        <strong
          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${accentClass}`}
        >
          {label}
        </strong>

        {item.images?.[0]?.url && (
          <figure className="overflow-hidden rounded-lg border border-slate-800">
            <img
              src={item.images[0].url}
              alt={item.images[0].altText || item.title}
              className="h-32 w-full object-cover"
              loading="lazy"
            />
          </figure>
        )}

        <h4 className="text-base font-semibold text-white">
          <Link to={`/items/${item.type}/${item.id}`} className="hover:text-sky-300">
            {item.title}
          </Link>
        </h4>

        <p className="line-clamp-3 text-sm text-slate-300">{item.description}</p>
      </header>

      <footer className="space-y-1.5 border-t border-slate-800/80 pt-2.5 text-xs text-slate-400">
        <p className="inline-flex items-center gap-1.5 capitalize text-slate-300">
          <Tag className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          {item.category}
        </p>
        <address className="flex items-start gap-1.5 not-italic text-slate-300">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
          {item.location?.label || 'Location not specified'}
        </address>
        <p className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
          <time dateTime={item.occurredAt || ''}>{formatMatchDate(item.occurredAt)}</time>
        </p>
      </footer>
    </section>
  );
}

/**
 * Displays a potential Lost/Found match with both item details, match percentage,
 * and Gemini AI explanation.
 */
export default function MatchCard({ match, onDismiss, dismissing = false }) {
  const compositeScore = Math.round(match.scores?.composite ?? 0);
  const isHighConfidence = compositeScore >= 75;
  const usedGemini = match.aiProvider === 'gemini';

  return (
    <article className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <hgroup className="flex flex-wrap items-center gap-3">
          <strong
            className={`rounded-full px-3 py-1 text-sm font-bold ${
              isHighConfidence
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
            }`}
          >
            {compositeScore}% Match
          </strong>

          <small className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            {usedGemini ? 'Gemini AI Analysis' : 'Signal Similarity Fallback'}
          </small>

          {match.status && (
            <small className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-medium capitalize text-slate-300">
              {match.status.replace(/_/g, ' ')}
            </small>
          )}
        </hgroup>

        <nav aria-label="Match actions" className="flex flex-wrap items-center gap-2">
          <Link
            to={`/matches/${match.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verification Room
          </Link>

          {onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(match.id)}
              disabled={dismissing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {dismissing ? 'Dismissing...' : 'Dismiss'}
            </button>
          )}
        </nav>
      </header>

      <section aria-label="Matched items comparison" className="grid gap-4 md:grid-cols-2">
        <ItemSnapshotPanel
          item={match.lostItem}
          label="Lost Item"
          accentClass="bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40"
        />
        <ItemSnapshotPanel
          item={match.foundItem}
          label="Found Item"
          accentClass="bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
        />
      </section>

      <aside
        aria-label="AI match explanation"
        className="space-y-1.5 rounded-xl border border-sky-500/30 bg-sky-950/30 p-4 text-sm text-sky-100"
      >
        <strong className="flex items-center gap-1.5 font-semibold text-sky-300">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Why Detective AI Matched These Items
        </strong>
        <p className="leading-relaxed text-slate-200">{match.aiRationale}</p>
      </aside>

      <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
        <summary className="cursor-pointer font-medium text-sky-300">
          Inspect signal score breakdown
        </summary>
        <dl className="mt-3 grid gap-2 sm:grid-cols-5">
          <section className="rounded-lg border border-slate-800 p-2.5">
            <dt className="text-slate-400">Text &amp; Title</dt>
            <dd className="mt-0.5 font-semibold text-white">{match.scores?.semantic ?? 0}%</dd>
          </section>
          <section className="rounded-lg border border-slate-800 p-2.5">
            <dt className="text-slate-400">Category</dt>
            <dd className="mt-0.5 font-semibold text-white">{match.scores?.category ?? 0}%</dd>
          </section>
          <section className="rounded-lg border border-slate-800 p-2.5">
            <dt className="text-slate-400">Location</dt>
            <dd className="mt-0.5 font-semibold text-white">{match.scores?.spatial ?? 0}%</dd>
          </section>
          <section className="rounded-lg border border-slate-800 p-2.5">
            <dt className="text-slate-400">Timing</dt>
            <dd className="mt-0.5 font-semibold text-white">{match.scores?.temporal ?? 0}%</dd>
          </section>
          <section className="rounded-lg border border-slate-800 p-2.5">
            <dt className="text-slate-400">Gemini AI</dt>
            <dd className="mt-0.5 font-semibold text-white">
              {match.scores?.ai !== null && match.scores?.ai !== undefined
                ? `${match.scores.ai}%`
                : 'N/A'}
            </dd>
          </section>
        </dl>
      </details>
    </article>
  );
}
