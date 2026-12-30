import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Globe, DollarSign, Clock, Hash } from 'lucide-react';
import apiClient, { getApiErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';

function RiskGauge({ score = 0 }) {
  const pct = Math.round(Math.min(Math.max(score, 0), 1) * 100);
  const strokeColor =
    pct >= 70 ? '#fb7185' : pct >= 40 ? '#fbbf24' : '#34d399';
  const radius = 58;
  const circumference = Math.PI * radius; // semicircle
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 150 90" className="h-32 w-56">
        <path
          d="M 17 78 A 58 58 0 0 1 133 78"
          fill="none"
          stroke="#1e293b"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 17 78 A 58 58 0 0 1 133 78"
          fill="none"
          stroke={strokeColor}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s ease' }}
        />
        <text
          x="75"
          y="64"
          textAnchor="middle"
          className="fill-white text-2xl font-bold"
          style={{ fontSize: '26px', fontVariantNumeric: 'tabular-nums' }}
        >
          {pct}%
        </text>
        <text
          x="75"
          y="82"
          textAnchor="middle"
          className="fill-slate-400"
          style={{ fontSize: '10px', letterSpacing: '0.08em' }}
        >
          RISK SCORE
        </text>
      </svg>
    </div>
  );
}

function generateTxnId() {
  return `TXN-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
}

export default function FraudPage() {
  const [transactionId, setTransactionId] = useState(generateTxnId);
  const [amount, setAmount] = useState('7500');
  const [accountAgeDays, setAccountAgeDays] = useState('5');
  const [locationChange, setLocationChange] = useState(true);

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadTransactions = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await apiClient.get('/api/transactions?limit=25');
      setHistory(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load transactions.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(amount);
    const parsedAge = parseInt(accountAgeDays, 10);

    if (transactionId.trim().length < 2) {
      setError('Transaction ID must be at least 2 characters.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be a positive number.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 0) {
      setError('Account age must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/api/fraud-detection', {
        transaction_id: transactionId.trim(),
        amount: parsedAmount,
        account_age_days: parsedAge,
        location_change: locationChange,
      });
      setResult(data);
      setHistory((prev) => [data, ...prev]);
      setTransactionId(generateTxnId());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Fraud detection check failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Fraud Detection</h2>
        <p className="text-sm text-slate-400">
          Score financial transactions for risk anomalies and inspect flagged activity.
        </p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Transaction Risk Checker</h3>
              <p className="text-xs text-slate-400">Calls POST /api/fraud-detection</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="fraud-txn-id"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Transaction ID
            </label>
            <div className="relative">
              <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="fraud-txn-id"
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="TXN-9050"
                className="input-field pl-10 font-mono"
                disabled={submitting}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fraud-amount"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Amount (USD)
              </label>
              <div className="relative">
                <DollarSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="fraud-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-field pl-10 tabular-nums"
                  disabled={submitting}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="fraud-age"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Account Age (days)
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="fraud-age"
                  type="number"
                  min="0"
                  step="1"
                  value={accountAgeDays}
                  onChange={(e) => setAccountAgeDays(e.target.value)}
                  className="input-field pl-10 tabular-nums"
                  disabled={submitting}
                />
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 transition hover:border-slate-700">
            <div className="flex items-center gap-3">
              <Globe className="h-4 w-4 text-sky-400" />
              <div>
                <p className="text-sm font-medium text-slate-200">Location Change Detected</p>
                <p className="text-xs text-slate-400">
                  Flag if transaction originated from an unusual region
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={locationChange}
              onChange={(e) => setLocationChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-600 focus:ring-indigo-500"
              disabled={submitting}
            />
          </label>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? (
              <Spinner className="h-4 w-4 text-white" label="Scoring risk..." />
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                <span>Evaluate Transaction Risk</span>
              </>
            )}
          </button>
        </form>

        {/* Risk Result */}
        <div className="card flex flex-col justify-center p-6">
          {result ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Transaction
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-white">
                    {result.transaction_id}
                  </p>
                </div>
                <StatusBadge value={result.status} className="px-3 py-1 text-sm" />
              </div>

              <RiskGauge score={result.risk_score} />

              {/* Linear Risk Bar */}
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                  <span>Safe (0%)</span>
                  <span>Flagged (40%)</span>
                  <span>Suspicious (70%+)</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      result.risk_score >= 0.7
                        ? 'bg-rose-500'
                        : result.risk_score >= 0.4
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.round(result.risk_score * 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <p className="text-[11px] text-slate-400">Amount</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                    ${result.amount.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <p className="text-[11px] text-slate-400">Account Age</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                    {result.account_age_days}d
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <p className="text-[11px] text-slate-400">Geo Change</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {result.location_change ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Risk Reason
                </p>
                <p className="mt-1 text-sm text-slate-200">{result.reason}</p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={ShieldCheck}
              title="No transaction scored yet"
              description="Submit a transaction on the left to compute its fraud risk score, status, and explanation."
            />
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">Recent Transactions</h3>
          <span className="text-xs tabular-nums text-slate-400">{history.length} shown</span>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-12">
            <Spinner label="Loading transactions..." />
          </div>
        ) : history.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShieldCheck}
              title="No transactions found"
              description="Scored transactions will appear in this log."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/50 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Transaction ID</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Age</th>
                  <th className="px-4 py-3 font-medium">Geo Shift</th>
                  <th className="px-4 py-3 font-medium">Risk Score</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {history.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-indigo-300">
                      {tx.transaction_id}
                    </td>
                    <td className="px-4 py-3.5 font-medium tabular-nums text-white">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-300">
                      {tx.account_age_days}d
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {tx.location_change ? 'Yes' : 'No'}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              tx.risk_score >= 0.7
                                ? 'bg-rose-500'
                                : tx.risk_score >= 0.4
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                            }`}
                            style={{ width: `${Math.round(tx.risk_score * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium tabular-nums text-slate-200">
                          {Math.round(tx.risk_score * 100)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={tx.status} />
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-xs text-slate-400">
                      <p className="line-clamp-2">{tx.reason}</p>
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
