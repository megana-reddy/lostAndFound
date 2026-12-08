import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusNotice from '../components/common/StatusNotice';
import ItemCard from '../components/items/ItemCard';
import { fetchItems, ITEM_CATEGORIES } from '../services/itemService';

const INITIAL_FILTERS = {
  q: '',
  type: 'all',
  category: 'all',
  location: '',
  date: '',
};

export default function ExplorePage() {
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    totalItems: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadItems = useCallback(async (filters, targetPage) => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetchItems({
        ...filters,
        page: targetPage,
        limit: 9,
      });
      setItems(response.items || []);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (error) {
      setItems([]);
      setErrorMessage(error.message || 'Failed to load lost and found items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems(appliedFilters, page);
  }, [appliedFilters, page, loadItems]);

  function handleFilterSubmit(event) {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  }

  function handleClearFilters() {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  }

  const hasActiveFilters =
    appliedFilters.q !== '' ||
    appliedFilters.type !== 'all' ||
    appliedFilters.category !== 'all' ||
    appliedFilters.location !== '' ||
    appliedFilters.date !== '';

  return (
    <article className="space-y-8">
      <PageHeader
        eyebrow="Public Directory"
        title="Browse Lost & Found Items"
        subtitle="Search reported lost and found items by keyword, status, category, location, or date."
      />

      <section aria-label="Browse workspace" className="grid gap-6 lg:grid-cols-[20rem_1fr]">
        <aside
          aria-label="Search and filter controls"
          className="h-fit rounded-2xl border border-slate-800 bg-slate-900/75 p-5"
        >
          <form className="space-y-5" onSubmit={handleFilterSubmit}>
            <fieldset className="space-y-4">
              <legend className="flex items-center gap-2 text-base font-semibold text-white">
                <Filter className="h-4 w-4 text-sky-400" aria-hidden="true" />
                Search &amp; Filter
              </legend>

              <p className="space-y-1.5">
                <label htmlFor="filter-keyword" className="block text-sm font-medium text-slate-300">
                  Item Name or Description
                </label>
                <input
                  id="filter-keyword"
                  name="q"
                  type="search"
                  value={draftFilters.q}
                  onChange={(event) =>
                    setDraftFilters((prev) => ({ ...prev, q: event.target.value }))
                  }
                  placeholder="e.g., backpack, earbuds, keys"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                />
              </p>

              <p className="space-y-1.5">
                <label htmlFor="filter-type" className="block text-sm font-medium text-slate-300">
                  Lost or Found
                </label>
                <select
                  id="filter-type"
                  name="type"
                  value={draftFilters.type}
                  onChange={(event) => {
                    const nextType = event.target.value;
                    const updated = { ...draftFilters, type: nextType };
                    setDraftFilters(updated);
                    setAppliedFilters(updated);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="all">All Items</option>
                  <option value="lost">Lost Items</option>
                  <option value="found">Found Items</option>
                </select>
              </p>

              <p className="space-y-1.5">
                <label
                  htmlFor="filter-category"
                  className="block text-sm font-medium text-slate-300"
                >
                  Category
                </label>
                <select
                  id="filter-category"
                  name="category"
                  value={draftFilters.category}
                  onChange={(event) => {
                    const nextCategory = event.target.value;
                    const updated = { ...draftFilters, category: nextCategory };
                    setDraftFilters(updated);
                    setAppliedFilters(updated);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="all">All Categories</option>
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </p>

              <p className="space-y-1.5">
                <label
                  htmlFor="filter-location"
                  className="block text-sm font-medium text-slate-300"
                >
                  Location
                </label>
                <input
                  id="filter-location"
                  name="location"
                  type="text"
                  value={draftFilters.location}
                  onChange={(event) =>
                    setDraftFilters((prev) => ({ ...prev, location: event.target.value }))
                  }
                  placeholder="e.g., Library, Cafeteria"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                />
              </p>

              <p className="space-y-1.5">
                <label htmlFor="filter-date" className="block text-sm font-medium text-slate-300">
                  Date Lost / Found
                </label>
                <input
                  id="filter-date"
                  name="date"
                  type="date"
                  value={draftFilters.date}
                  onChange={(event) => {
                    const nextDate = event.target.value;
                    const updated = { ...draftFilters, date: nextDate };
                    setDraftFilters(updated);
                    setAppliedFilters(updated);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </p>
            </fieldset>

            <section aria-label="Filter form actions" className="flex flex-col gap-2.5">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Apply Filters
              </button>

              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Clear All Filters
              </button>
            </section>
          </form>
        </aside>

        <section aria-labelledby="results-heading" className="space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-heading" className="text-lg font-semibold text-white">
              Reported Items ({pagination.totalItems})
            </h2>
            <nav aria-label="Report shortcuts" className="flex flex-wrap gap-2">
              <Link
                to="/report-lost"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                + Report Lost
              </Link>
              <Link
                to="/report-found"
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/25"
              >
                + Report Found
              </Link>
            </nav>
          </header>

          {loading && (
            <StatusNotice title="Loading items...">
              Fetching reported lost and found items from Cloud Firestore.
            </StatusNotice>
          )}

          {!loading && errorMessage && (
            <StatusNotice variant="error" title="Could not load items">
              {errorMessage}
            </StatusNotice>
          )}

          {!loading && !errorMessage && items.length === 0 && (
            <section
              aria-label="Empty results"
              className="space-y-4 rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-8 text-center"
            >
              <p className="text-base font-medium text-white">
                {hasActiveFilters
                  ? 'No items matched your search and filter criteria.'
                  : 'No lost or found items have been reported yet.'}
              </p>
              <p className="text-sm text-slate-400">
                {hasActiveFilters
                  ? 'Try clearing your filters or broadening your search terms.'
                  : 'Sign in with Google to submit the first lost or found item report.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Clear All Filters
                </button>
              )}
            </section>
          )}

          {!loading && !errorMessage && items.length > 0 && (
            <>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <li key={`${item.type}-${item.id}`}>
                    <ItemCard item={item} />
                  </li>
                ))}
              </ul>

              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="flex items-center justify-between gap-4 border-t border-slate-800 pt-4 text-sm"
                >
                  <button
                    type="button"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 font-medium text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>

                  <p className="text-slate-400">
                    Page <strong className="text-white">{pagination.page}</strong> of{' '}
                    <strong className="text-white">{pagination.totalPages}</strong>
                  </p>

                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 font-medium text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </section>
    </article>
  );
}
