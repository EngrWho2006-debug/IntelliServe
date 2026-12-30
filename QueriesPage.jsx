import { useCallback, useEffect, useState } from 'react';
import { Tags, Sparkles, Copy, Check, Inbox } from 'lucide-react';
import apiClient, { getApiErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';

const SAMPLE_QUERIES = [
  'I was charged twice on my monthly invoice and need a refund.',
  'Our webhook endpoint keeps returning 502 errors since morning.',
  'I cannot sign in because my 2FA phone was replaced.',
];

export default function QueriesPage() {
  const [queryText, setQueryText] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadQueries = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await apiClient.get('/api/queries?limit=25');
      setHistory(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load classified queries.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadQueries();
  }, [loadQueries]);

  const handleClassify = async (e) => {
    e.preventDefault();
    setError('');
    if (queryText.trim().length < 3) {
      setError('Please enter at least 3 characters for the customer query.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/api/classify-query', {
        query_text: queryText.trim(),
      });
      setResult(data);
      setHistory((prev) => [data, ...prev]);
      setQueryText('');
      setCopied(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Query classification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.suggested_response) return;
    try {
      await navigator.clipboard.writeText(result.suggested_response);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Query Classifier</h2>
        <p className="text-sm text-slate-400">
          Automatically categorize incoming customer queries and generate suggested replies.
        </p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form Card */}
        <form onSubmit={handleClassify} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
              <Tags className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Classify a Customer Query</h3>
              <p className="text-xs text-slate-400">Calls POST /api/classify-query</p>
            </div>
          </div>

          <textarea
            rows={5}
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Paste a customer support message here..."
            className="input-field resize-none"
            disabled={submitting}
          />

          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQueryText(sample)}
                className="rounded-lg border border-slate-700/80 bg-slate-950/60 px-2.5 py-1 text-[11px] text-slate-400 transition hover:border-indigo-500/40 hover:text-slate-200"
              >
                {sample.slice(0, 38)}…
              </button>
            ))}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? (
              <Spinner className="h-4 w-4 text-white" label="Classifying..." />
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Classify Query</span>
              </>
            )}
          </button>
        </form>

        {/* Result Card */}
        <div className="card flex flex-col justify-between p-6">
          {result ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Predicted Category
                  </p>
                  <div className="mt-2 flex items-center gap-2.5">
                    <StatusBadge value={result.category} className="px-3 py-1 text-sm" />
                    <StatusBadge value={result.status} />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Confidence
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                    {Math.round(result.confidence * 100)}%
                  </p>
                </div>
              </div>

              {/* Confidence Bar */}
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.round(result.confidence * 100)}%` }}
                />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Original Query
                </p>
                <p className="text-sm text-slate-200">{result.query_text}</p>
              </div>

              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                    Suggested Response
                  </p>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-indigo-300 transition hover:bg-indigo-500/20"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-slate-100">
                  {result.suggested_response}
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Tags}
              title="No prediction yet"
              description="Submit a query on the left to inspect its predicted category, confidence score, and AI-drafted reply."
            />
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">Recent Classified Queries</h3>
          <span className="text-xs tabular-nums text-slate-400">{history.length} shown</span>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-12">
            <Spinner label="Loading queries..." />
          </div>
        ) : history.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Inbox}
              title="No queries in database"
              description="Classified queries will appear here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/50 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Query</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Confidence</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {history.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-800/40">
                    <td className="max-w-md px-5 py-3.5 text-slate-200">
                      <p className="line-clamp-2">{item.query_text}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={item.category} />
                    </td>
                    <td className="px-4 py-3.5 font-medium tabular-nums text-slate-300">
                      {Math.round(item.confidence * 100)}%
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
