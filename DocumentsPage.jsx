import { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud, FileText, CheckCircle2, Receipt, Hash, DollarSign } from 'lucide-react';
import apiClient, { getApiErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import { Spinner } from '../components/Spinner';

const ACCEPTED_TYPES = '.pdf,.txt,.csv,.png,.jpg,.jpeg,.doc,.docx';

export default function DocumentsPage() {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const loadDocuments = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data } = await apiClient.get('/api/documents?limit=25');
      setDocuments(data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load uploaded documents.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const uploadFile = async (file) => {
    if (!file) return;
    setError('');
    setSelectedFile(file);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await apiClient.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      setDocuments((prev) => [data, ...prev]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Document upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white">Document Intelligence</h2>
        <p className="text-sm text-slate-400">
          Upload invoices, receipts, contracts, or reports to extract structured fields.
        </p>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Dropzone */}
        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-400">
              <UploadCloud className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Upload Document</h3>
              <p className="text-xs text-slate-400">Calls POST /api/documents/upload (max 10 MB)</p>
            </div>
          </div>

          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => !uploading && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                inputRef.current?.click();
              }
            }}
            className={`flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? 'border-indigo-400 bg-indigo-500/15'
                : 'border-slate-700 bg-slate-950/50 hover:border-indigo-500/60 hover:bg-slate-950/80'
            } ${uploading ? 'pointer-events-none opacity-75' : ''}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={handleFileChange}
              className="hidden"
            />
            {uploading ? (
              <Spinner className="h-8 w-8 text-indigo-400" label={`Processing ${selectedFile?.name}...`} />
            ) : (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-indigo-400">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-100">
                  Drag &amp; drop a file here, or click to browse
                </p>
                <p className="mt-1.5 text-xs text-slate-400">
                  Supports PDF, TXT, CSV, PNG, JPG, DOC, and DOCX
                </p>
              </>
            )}
          </div>
        </div>

        {/* Extraction Result */}
        <div className="card flex flex-col justify-center p-6">
          {result ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      Extraction Complete
                    </span>
                  </div>
                  <p className="mt-1 truncate text-base font-semibold text-white">
                    {result.filename}
                  </p>
                </div>
                <StatusBadge value={result.processing_status} />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Receipt className="h-3.5 w-3.5" />
                    <span>Type</span>
                  </div>
                  <div className="mt-1.5">
                    <StatusBadge value={result.document_type} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Hash className="h-3.5 w-3.5" />
                    <span>Invoice No.</span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-white">
                    {result.invoice_number || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <DollarSign className="h-3.5 w-3.5" />
                    <span>Amount</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold tabular-nums text-white">
                    {result.amount != null
                      ? `$${result.amount.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Extracted Text Preview
                </p>
                <p className="max-h-36 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                  {result.extracted_text}
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No document extracted yet"
              description="Upload a file on the left (try a .txt file with 'INV-1234' and '$450.00'!) to see extracted metadata."
            />
          )}
        </div>
      </div>

      {/* Documents Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">Stored Documents</h3>
          <span className="text-xs tabular-nums text-slate-400">{documents.length} shown</span>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-12">
            <Spinner label="Loading documents..." />
          </div>
        ) : documents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FileText}
              title="No documents uploaded"
              description="Uploaded files and extracted invoice metadata will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-950/50 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Filename</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Invoice #</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Uploaded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {documents.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setResult(doc)}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-100">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-indigo-400" />
                        <span className="max-w-xs truncate">{doc.filename}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={doc.document_type} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                      {doc.invoice_number || '—'}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-200">
                      {doc.amount != null
                        ? `$${doc.amount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={doc.processing_status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {new Date(doc.created_at).toLocaleDateString()}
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
