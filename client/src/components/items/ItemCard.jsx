import { Link } from 'react-router-dom';
import { Calendar, ImageOff, MapPin, Pencil, Tag, Trash2 } from 'lucide-react';

function formatDisplayDate(isoDate) {
  if (!isoDate) {
    return 'Unknown date';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Reusable semantic <article> card for displaying a lost or found item.
 */
export default function ItemCard({ item, showActions = false, onDelete, deleting = false }) {
  const primaryImage = item.images?.[0] || null;
  const isLost = item.type === 'lost';

  return (
    <article className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition-colors hover:border-slate-700">
      <section aria-label="Item summary" className="space-y-3">
        <figure className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          {primaryImage?.url ? (
            <img
              src={primaryImage.url}
              alt={primaryImage.altText || item.title}
              className="h-44 w-full object-cover"
              loading="lazy"
            />
          ) : (
            <p className="flex h-36 flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
              No image provided
            </p>
          )}
          <figcaption className="flex items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-xs">
            <strong
              className={`rounded-full px-2.5 py-0.5 font-semibold uppercase tracking-wide ${
                isLost
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              }`}
            >
              {isLost ? 'Lost' : 'Found'}
            </strong>
            <small className="inline-flex items-center gap-1 capitalize text-slate-300">
              <Tag className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              {item.category}
            </small>
          </figcaption>
        </figure>

        <h3 className="text-lg font-semibold leading-snug text-white">
          <Link
            to={`/items/${item.type}/${item.id}`}
            className="hover:text-sky-300"
          >
            {item.title}
          </Link>
        </h3>

        <p className="line-clamp-3 text-sm leading-relaxed text-slate-300">
          {item.description}
        </p>
      </section>

      <footer className="space-y-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
        <address className="flex items-start gap-2 not-italic text-slate-300">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
          {item.location?.label || 'Location not specified'}
        </address>

        <p className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
          <time dateTime={item.occurredAt || ''}>{formatDisplayDate(item.occurredAt)}</time>
        </p>

        <nav aria-label="Item actions" className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            to={`/items/${item.type}/${item.id}`}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 hover:text-white"
          >
            View Details
          </Link>

          {showActions && (
            <>
              <Link
                to={`/items/${item.type}/${item.id}/edit`}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/20"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </Link>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  disabled={deleting}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </>
          )}
        </nav>
      </footer>
    </article>
  );
}
