import { useEffect, useState } from 'react';
import { ArrowRight, Clock3, FileText, MessageCircle, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatDate, shortTime } from '../lib/format';
import { entityId, type Conversation, type KnowledgeDocument } from '../types';

export function HistoryPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [query, setQuery] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ documents: KnowledgeDocument[] }>('/documents').then((result) => setDocuments(result.documents)).catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (documentId) params.set('documentId', documentId);
      api<{ conversations: Conversation[] }>(`/history${params.size ? `?${params.toString()}` : ''}`)
        .then((result) => setConversations(result.conversations))
        .catch((reason: Error) => setError(reason.message))
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, documentId]);

  return <div className="history-page"><section className="history-intro"><div><span className="section-eyebrow">YOUR CURIOSITY, KEPT CLOSE</span><h2>Conversations that stay useful.</h2><p>Search past questions and return to the document when you are ready to dig deeper.</p></div><div className="history-count"><span><MessageCircle size={17} /></span><b>{conversations.length}</b><small>{conversations.length === 1 ? 'conversation' : 'conversations'}</small></div></section>
    <section className="history-panel"><div className="history-toolbar"><label className="search-box history-search"><Search size={17} /><input aria-label="Search conversations" placeholder="Search questions and answers…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="filter-select"><span>Document</span><select aria-label="Filter by document" value={documentId} onChange={(event) => setDocumentId(event.target.value)}><option value="">All documents</option>{documents.map((document) => <option key={entityId(document)} value={entityId(document)}>{document.name}</option>)}</select></label></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="history-skeleton">{[0, 1, 2].map((item) => <span key={item} />)}</div> : conversations.length ? <div className="history-list">{conversations.map((conversation) => { const doc = typeof conversation.document === 'string' ? null : conversation.document; const id = doc ? entityId(doc) : ''; return <article className="history-item" key={entityId(conversation)}><span className="history-item-icon"><Sparkles size={17} /></span><div className="history-item-content"><div className="history-item-top"><span className="history-question-label">QUESTION</span><span className="history-time"><Clock3 size={13} />{shortTime(conversation.createdAt)}</span></div><h3>{conversation.question}</h3><p>{conversation.answer.replace(/[#*`>_]/g, '').slice(0, 210)}{conversation.answer.length > 210 ? '…' : ''}</p><div className="history-item-bottom"><span className="history-document"><FileText size={14} />{doc?.name ?? 'Document'}</span><span className={`provider-label ${conversation.provider === 'local' ? 'provider-local' : ''}`}>{conversation.provider === 'local' ? 'LOCAL SEARCH' : 'AI RESPONSE'}</span></div></div>{id && <Link className="history-open" to={`/documents/${id}`} aria-label={`Open conversation about ${doc?.name}`}><ArrowRight size={17} /></Link>}</article>; })}</div> : <div className="empty-state history-empty"><div className="empty-state-icon"><MessageCircle size={23} /></div><h3>{query || documentId ? 'No conversations found.' : 'Your story starts with a question.'}</h3><p>{query || documentId ? 'Try another search or choose a different document.' : 'Open a document and ask Folio to find something useful.'}</p><Link className="button button-secondary" to="/documents">Browse your library <ArrowRight size={15} /></Link></div>}
      {!loading && conversations.length > 0 && <div className="history-footer">Showing {conversations.length} most recent {conversations.length === 1 ? 'conversation' : 'conversations'} <span>·</span> {formatDate(conversations[0].createdAt, { month: 'short', day: 'numeric' })}</div>}
    </section>
  </div>;
}
