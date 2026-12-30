import { useCallback, useEffect, useState } from 'react';
import { HeartPulse, Smile, Meh, Frown, Send, MessageCircle } from 'lucide-react';
import apiClient, { getApiErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';

const SENTIMENT_META = {
  positive: {
    icon: Smile,
    color: 'text-emerald-400',
    bar: 'from-emerald-500 to-teal-400',
    ring: 'border-emerald-500/30 bg-emerald-500/10',
  },
  neutral: {
    icon: Meh,
    color: 'text-amber-400',
    bar: 'from-amber-500 to-yellow-400',
    ring: 'border-amber-500/30 bg-amber-500/10',
  },
  negative: {
    icon: Frown,
    color: 'text-rose-400',
    bar: 'from-rose-500 to-pink-500',
    ring: 'border-rose-500/30 bg-rose-500/10',
  },
};

export default function SentimentPage() {
  const [customerName, setCustomerName] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadFeedback = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await apiClient.get('/api/feedback?limit=30');
      setHistory(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load feedback entries.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (feedbackText.trim().length < 3) {
      setError('Please enter at least 3 characters of customer feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/api/sentiment', {
        customer_name: customerName.trim() || 'Anonymous',
        feedback_text: feedbackText.trim(),
      });
      setResult(data);
      setHistory((prev) => [data, ...prev]);
      setCustomerName('');
      setFeedbackText('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Sentiment analysis failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const resultMeta =
    SENTIMENT_META[result?.sentiment?.toLowerCase()] || SENTIMENT_META.neutral;
  const ResultIcon = resultMeta.icon;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Sentiment Analysis</h2>
        <p className="text-sm text-slate-400">
          Analyze customer feedback polarity and track confidence scores across reviews.
        </p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <HeartPulse className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Analyze Customer Feedback</h3>
              <p className="text-xs text-slate-400">Calls POST /api/sentiment</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="sentiment-name"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Customer Name (optional)
            </label>
            <input
              id="sentiment-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g., Priya Sharma"
              className="input-field"
              disabled={submitting}
            />
          </div>

          <div>
            <label
              htmlFor="sentiment-text"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Feedback Text
            </label>
            <textarea
              id="sentiment-text"
              rows={5}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Paste a customer review, survey response, or CSAT comment..."
              className="input-field resize-none"
              disabled={submitting}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? (
              <Spinner className="h-4 w-4 text-white" label="Analyzing..." />
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Analyze Sentiment</span>
              </>
            )}
          </button>
        </form>

        {/* Prediction Result */}
        <div className="card flex flex-col justify-center p-6">
          {result ? (
            <div className="space-y-5">
              <div
                className={`flex items-center justify-between gap-4 rounded-2xl border p-5 ${resultMeta.ring}`}
              >
                <div className="flex items-center gap-3.5">
                  <div className={`rounded-xl bg-slate-950/60 p-3 ${resultMeta.color}`}>
                    <ResultIcon className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      Detected Sentiment
                    </p>
                    <div className="mt-1">
                      <StatusBadge value={result.sentiment} className="px-3 py-1 text-sm" />
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Confidence
                  </p>
                  <p className="mt-0.5 text-3xl font-bold tabular-nums text-white">
                    {Math.round(result.confidence * 100)}%
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                  <span>Confidence Meter</span>
                  <span className="tabular-nums text-slate-200">
                    {(result.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${resultMeta.bar}`}
                    style={{ width: `${Math.round(result.confidence * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-xs font-semibold text-slate-300">{result.customer_name}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-200">
                  &ldquo;{result.feedback_text}&rdquo;
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={HeartPulse}
              title="Ready to analyze feedback"
              description="Submit a customer message to classify it as Positive, Neutral, or Negative."
            />
          )}
        </div>
      </div>

      {/* Feedback Feed */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">Recent Feedback History</h3>
          <span className="text-xs tabular-nums text-slate-400">{history.length} entries</span>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-12">
            <Spinner label="Loading feedback..." />
          </div>
        ) : history.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={MessageCircle}
              title="No feedback entries yet"
              description="Analyzed feedback will be stored and listed here."
            />
          </div>
        ) : (
          <div className="grid gap-3 p-5 md:grid-cols-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 transition hover:border-slate-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-slate-200">
                    {item.customer_name}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] tabular-nums text-slate-400">
                      {Math.round(item.confidence * 100)}%
                    </span>
                    <StatusBadge value={item.sentiment} />
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {item.feedback_text}
                </p>
                <p className="mt-2 text-[11px] text-slate-500">
                  {new Date(item.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
