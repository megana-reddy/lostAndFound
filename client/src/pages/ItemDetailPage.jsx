import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ImageOff, MapPin, Pencil, Tag, Trash2 } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import { useAuth } from '../context/AuthContext';
import { deleteItem, fetchItemById } from '../services/itemService';

export default function ItemDetailPage() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const { user, getIdToken } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setErrorMessage('');
      try {
        const result = await fetchItemById(type, id);
        if (active) {
          setItem(result.item);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error.message || 'Item not found.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [type, id]);

  async function handleDelete() {
    if (!item || !window.confirm(`Delete "${item.title}" permanently?`)) {
      return;
    }

    setDeleting(true);
    setErrorMessage('');
    try {
      const token = await getIdToken();
      await deleteItem(item.type, item.id, token);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setErrorMessage(error.message || 'Failed to delete item.');
      setDeleting(false);
    }
  }

  const isOwner = Boolean(user && item && user.uid === item.reporterUid);

  return (
    <article className="space-y-6">
      <nav aria-label="Breadcrumb">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 text-sm font-medium text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Browse Items
        </Link>
      </nav>

      {loading && (
        <StatusNotice title="Loading item details...">
          Retrieving item report from Cloud Firestore.
        </StatusNotice>
      )}

      {!loading && errorMessage && (
        <StatusNotice variant="error" title="Error loading item">
          {errorMessage}
        </StatusNotice>
      )}

      {!loading && item && (
        <>
          <PageHeader
            eyebrow={`${item.type === 'lost' ? 'Lost' : 'Found'} Item Report`}
            title={item.title}
            subtitle={`Reported in category "${item.category}".`}
          />

          <section aria-label="Item detail layout" className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <figure className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75">
              {item.images?.[0]?.url ? (
                <img
                  src={item.images[0].url}
                  alt={item.images[0].altText || item.title}
                  className="max-h-96 w-full object-cover"
                />
              ) : (
                <p className="flex h-64 flex-col items-center justify-center gap-2 text-sm text-slate-500">
                  <ImageOff className="h-8 w-8" aria-hidden="true" />
                  No image uploaded for this report
                </p>
              )}
              <figcaption className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
                Status:{' '}
                <strong className="uppercase text-white">{item.type}</strong> &bull; Case state:{' '}
                <strong className="capitalize text-sky-300">{item.status}</strong>
              </figcaption>
            </figure>

            <aside className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
              <section aria-labelledby="desc-heading" className="space-y-2">
                <h2 id="desc-heading" className="text-base font-semibold text-white">
                  Description
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </section>

              <dl className="space-y-3 border-t border-slate-800 pt-4 text-sm">
                <section className="flex items-start gap-2.5">
                  <Tag className="mt-0.5 h-4 w-4 text-sky-400" aria-hidden="true" />
                  <dt className="text-slate-400">Category:</dt>
                  <dd className="font-medium capitalize text-white">{item.category}</dd>
                </section>

                <section className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-sky-400" aria-hidden="true" />
                  <dt className="text-slate-400">
                    {item.type === 'found' ? 'Location Found:' : 'Location Lost:'}
                  </dt>
                  <dd className="font-medium text-white">
                    <address className="not-italic">{item.location?.label}</address>
                  </dd>
                </section>

                <section className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-sky-400" aria-hidden="true" />
                  <dt className="text-slate-400">
                    {item.type === 'found' ? 'Date Found:' : 'Date Lost:'}
                  </dt>
                  <dd className="font-medium text-white">
                    <time dateTime={item.occurredAt || ''}>
                      {item.occurredAt
                        ? new Date(item.occurredAt).toLocaleString()
                        : 'Not specified'}
                    </time>
                  </dd>
                </section>
              </dl>

              {isOwner && (
                <nav
                  aria-label="Owner actions"
                  className="flex flex-wrap gap-3 border-t border-slate-800 pt-4"
                >
                  <Link
                    to={`/items/${item.type}/${item.id}/edit`}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit Item
                  </Link>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {deleting ? 'Deleting...' : 'Delete Item'}
                  </button>
                </nav>
              )}
            </aside>
          </section>
        </>
      )}
    </article>
  );
}
