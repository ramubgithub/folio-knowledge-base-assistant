import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowDownUp, ArrowRight, Check, FileText, FileUp, FolderOpen, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { formatBytes, formatDate } from '../lib/format';
import { entityId, type KnowledgeDocument } from '../types';

function DocumentIcon({ extension }: { extension: string }) {
  return <span className={`file-icon file-${extension}`}><FileText size={19} /><small>{extension.toUpperCase()}</small></span>;
}

export function DocumentsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const picker = useRef<HTMLInputElement>(null);
  const queryMounted = useRef(false);
  const requestNumber = useRef(0);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadOpen, setUploadOpen] = useState(new URLSearchParams(location.search).get('upload') === '1');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [deleting, setDeleting] = useState('');

  const loadDocuments = async (search = query) => {
    const currentRequest = ++requestNumber.current;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      const result = await api<{ documents: KnowledgeDocument[] }>(`/documents${params.size ? `?${params.toString()}` : ''}`);
      if (currentRequest === requestNumber.current) setDocuments(result.documents);
    } catch (reason) {
      if (currentRequest === requestNumber.current) setError(reason instanceof Error ? reason.message : 'Could not load your documents.');
    } finally {
      if (currentRequest === requestNumber.current) setLoading(false);
    }
  };

  useEffect(() => { void loadDocuments(''); }, []);
  useEffect(() => {
    if (new URLSearchParams(location.search).get('upload') === '1') setUploadOpen(true);
  }, [location.search]);
  useEffect(() => {
    if (!queryMounted.current) { queryMounted.current = true; return; }
    const timeout = window.setTimeout(() => { void loadDocuments(query); }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);

  const chooseFile = (candidate?: File) => {
    if (!candidate) return;
    setError('');
    const extension = candidate.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'txt', 'md', 'markdown'].includes(extension ?? '')) {
      setFile(null);
      setError('Upload a PDF, TXT, or Markdown file.');
      return;
    }
    if (candidate.size > 10 * 1024 * 1024) {
      setFile(null);
      setError('That file is larger than the 10 MB limit.');
      return;
    }
    setFile(candidate);
  };

  const onPickerChange = (event: ChangeEvent<HTMLInputElement>) => chooseFile(event.target.files?.[0]);
  const onDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); };
  const upload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    const form = new FormData();
    form.append('file', file);
    try {
      const result = await api<{ document: KnowledgeDocument }>('/documents', { method: 'POST', body: form });
      setFile(null);
      setUploadOpen(false);
      navigate(`/documents/${entityId(result.document)}`);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The upload could not be completed.');
    } finally {
      setUploading(false);
      if (picker.current) picker.current.value = '';
    }
  };

  const remove = async (document: KnowledgeDocument) => {
    if (!window.confirm(`Delete “${document.name}” and its conversations?`)) return;
    setDeleting(entityId(document));
    try {
      await api(`/documents/${entityId(document)}`, { method: 'DELETE' });
      setDocuments((current) => current.filter((item) => entityId(item) !== entityId(document)));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this document.');
    } finally {
      setDeleting('');
    }
  };

  const closeUploader = () => {
    setUploadOpen(false);
    setFile(null);
    setError('');
    if (new URLSearchParams(location.search).has('upload')) navigate('/documents', { replace: true });
  };

  return <div className="library-page">
    <section className="library-intro"><div><span className="section-eyebrow">A HOME FOR YOUR KNOWLEDGE</span><h2>Your documents, all together.</h2><p>Upload your files, then ask questions to find the useful details inside.</p></div><button className="button button-primary" onClick={() => setUploadOpen(true)}><UploadCloud size={17} /> Upload a document</button></section>
    <div className="library-toolbar"><div className="library-count"><span className="count-icon"><FolderOpen size={16} /></span><b>{loading ? 'Loading…' : `${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}</b><span className="toolbar-divider" /> <span>PDF, TXT & Markdown</span></div><label className="search-box"><Search size={17} /><input aria-label="Search documents" placeholder="Search your library…" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ F</kbd></label><button className="sort-button" title="Sorted by newest first"><ArrowDownUp size={15} /> Newest</button></div>
    {error && <div className="inline-error" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
    {loading ? <div className="document-grid">{[0, 1, 2].map((item) => <div className="document-card card-skeleton" key={item}><span /><span /><span /></div>)}</div> : documents.length ? <div className="document-grid">{documents.map((document) => <article className="document-card" key={entityId(document)}><div className="document-card-top"><DocumentIcon extension={document.extension} /><button className="icon-button delete-document" title="Delete document" aria-label={`Delete ${document.name}`} onClick={() => void remove(document)} disabled={deleting === entityId(document)}>{deleting === entityId(document) ? <span className="tiny-spinner" /> : <Trash2 size={16} />}</button></div><Link className="document-title" to={`/documents/${entityId(document)}`}>{document.name}</Link><div className="document-subtitle">Added {formatDate(document.createdAt, { month: 'short', day: 'numeric' })}</div><div className="document-meta"><span>{document.wordCount.toLocaleString()} words</span><span className="meta-dot" /><span>{formatBytes(document.size)}</span></div><Link to={`/documents/${entityId(document)}`} className="document-open">Open document <ArrowRight size={15} /></Link></article>)}</div> : query ? <div className="empty-state"><div className="empty-state-icon"><Search size={23} /></div><h3>No documents match “{query}”</h3><p>Try another file name or clear your search.</p><button className="button button-secondary" onClick={() => setQuery('')}>Clear search</button></div> : <div className="empty-state library-empty"><div className="empty-art"><div className="empty-art-shadow" /><div className="empty-paper"><span /><span /><span /></div><span className="empty-star">✦</span></div><span className="section-eyebrow">START SMALL. FIND MORE.</span><h3>Your library is waiting.</h3><p>Add a handbook, project brief or set of notes.<br />Then ask Folio to find the details you need.</p><button className="button button-primary" onClick={() => setUploadOpen(true)}><FileUp size={17} /> Choose a document</button><span className="empty-formats"><Check size={14} /> PDFs, text files and Markdown · Up to 10 MB</span></div>}

    {uploadOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeUploader(); }}><section className="upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title"><div className="modal-heading"><div><span className="section-eyebrow">ADD TO YOUR PRIVATE LIBRARY</span><h3 id="upload-title">Bring in a document</h3></div><button className="icon-button" aria-label="Close upload dialog" onClick={closeUploader}><X size={19} /></button></div><p className="modal-subtitle">Folio will read the text so you can find answers in it.</p><input ref={picker} type="file" className="visually-hidden" accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown" onChange={onPickerChange} />
        <div className={`dropzone ${dragging ? 'dropzone-active' : ''} ${file ? 'dropzone-selected' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}><div className="dropzone-symbol">{file ? <FileText size={22} /> : <UploadCloud size={22} />}</div>{file ? <><b>{file.name}</b><small>{formatBytes(file.size)} · Ready to upload</small></> : <><b>Drop your file here</b><span>or <button className="inline-button" onClick={() => picker.current?.click()}>browse files</button></span><small>PDF, TXT or Markdown · Up to 10 MB</small></>}</div>
        {error && <div className="form-error upload-error" role="alert">{error}</div>}
        <div className="upload-modal-foot"><span><span className="secure-dot" /> Only you can access this file</span><div><button className="button button-quiet" onClick={closeUploader} disabled={uploading}>Cancel</button><button className="button button-primary" onClick={() => void upload()} disabled={!file || uploading}>{uploading ? <><span className="button-spinner" /> Reading file…</> : <><UploadCloud size={16} /> Upload document</>}</button></div></div>
      </section></div>}
  </div>;
}
