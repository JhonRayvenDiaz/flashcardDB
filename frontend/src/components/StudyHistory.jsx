import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Spinner from './Spinner';
import ErrorMessage from './ErrorMessage';
import EmptyState from './EmptyState';

const formatDateTime = (date) =>
  new Date(date).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function StudyHistory() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    api
      .get('/stats/history', { params: { page } })
      .then((res) => {
        if (cancelled) return;
        setItems((prev) => (page === 1 ? res.data.items : [...prev, ...res.data.items]));
        setHasMore(res.data.hasMore);
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <section className="card p-5">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Study history</h2>
      <ErrorMessage message={error} />

      {items.length === 0 && loading ? (
        <Spinner />
      ) : items.length === 0 && !error ? (
        <EmptyState
          title="No study history yet"
          message="Every time you mark a card, it is recorded here."
        />
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item._id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="line-clamp-2 break-words text-sm font-medium text-slate-800">
                    {item.question}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.deckTitle} · {formatDateTime(item.studiedAt)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    item.result === 'known'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {item.result === 'known' ? 'Known' : 'Need review'}
                </span>
              </li>
            ))}
          </ul>

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                className="btn-secondary"
                onClick={() => setPage((p) => p + 1)}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}