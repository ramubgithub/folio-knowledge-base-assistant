import { useEffect, useState } from 'react';
import { ArrowRight, BookOpenText, FileText, MessageCircle, Sparkles, UploadCloud, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api } from '../lib/api';
import { formatBytes, formatDate, shortTime } from '../lib/format';
import { entityId, type DashboardData, type KnowledgeDocument } from '../types';

function FileIcon({ document }: { document: KnowledgeDocument }) {
  return <span className={`file-icon file-${document.extension}`}><FileText size={19} /><small>{document.extension.toUpperCase()}</small></span>;
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<DashboardData>('/dashboard').then(setData).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false));
  }, []);

  const greetingName = user?.name.split(' ')[0] ?? 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const stats = [
    { title: 'Documents', value: data?.stats.documentCount ?? 0, note: 'files in your library', icon: BookOpenText, tint: 'blue' },
    { title: 'Questions asked', value: data?.stats.questionCount ?? 0, note: 'answers from your files', icon: MessageCircle, tint: 'purple' },
    { title: 'Words indexed', value: data?.stats.wordsIndexed ?? 0, note: 'ready to explore', icon: Zap, tint: 'amber' },
  ];

  return <div className="dashboard-page">
    <section className="welcome-banner"><div className="welcome-copy"><span className="eyebrow"><span className="eyebrow-dot" /> YOUR KNOWLEDGE, IN GOOD COMPANY</span><h2>{greeting}, {greetingName}<span className="wave">✳</span></h2><p>Your workspace is ready. Add a document or jump back into a conversation.</p><div className="welcome-actions"><button className="button button-primary" onClick={() => navigate('/documents?upload=1')}><UploadCloud size={17} /> Add your first document</button><Link className="button button-glass" to="/history">View conversations <ArrowRight size={16} /></Link></div></div><div className="welcome-art" aria-hidden="true"><div className="art-glow" /><div className="art-card art-card-back"><span className="art-line short" /><span className="art-line" /><span className="art-line medium" /><span className="art-line" /></div><div className="art-card art-card-front"><span className="art-card-icon"><FileText size={22} /></span><span className="art-line short" /><span className="art-line" /><span className="art-line medium" /></div><div className="art-sparkle sparkle-a">✦</div><div className="art-sparkle sparkle-b">✳</div></div><div className="banner-grain" /></section>

    {error && <div className="inline-error" role="alert">{error}</div>}
    <section className="stats-grid" aria-label="Workspace metrics">{stats.map(({ title, value, note, icon: Icon, tint }) => <article className="stat-card" key={title}><div className="stat-top"><span>{title}</span><span className={`stat-icon stat-${tint}`}><Icon size={17} /></span></div><div className="stat-number">{loading ? '—' : value.toLocaleString()}</div><div className="stat-note"><span className="stat-note-dot" />{note}</div></article>)}</section>

    <div className="dashboard-columns"><section className="panel recent-panel"><div className="panel-heading"><div><span className="section-eyebrow">YOUR LIBRARY</span><h3>Recently added</h3></div><Link className="text-link" to="/documents">View all <ArrowRight size={15} /></Link></div>
      {loading ? <div className="loading-skeleton"><span /><span /><span /></div> : data?.recentDocuments.length ? <div className="recent-files">{data.recentDocuments.map((document) => <Link to={`/documents/${entityId(document)}`} className="recent-file" key={entityId(document)}><FileIcon document={document} /><span className="recent-file-name"><b>{document.name}</b><small>{shortTime(document.createdAt)} <span>·</span> {document.wordCount.toLocaleString()} words</small></span><span className="file-size">{formatBytes(document.size)}</span><ArrowRight className="recent-arrow" size={16} /></Link>)}</div> : <div className="empty-mini"><div className="empty-icon"><BookOpenText size={20} /></div><b>Your library is ready for its first file.</b><p>Upload a PDF, text file or Markdown note to begin.</p><Link className="text-link" to="/documents?upload=1">Add a document <ArrowRight size={14} /></Link></div>}
    </section>
    <section className="panel conversation-panel"><div className="panel-heading"><div><span className="section-eyebrow">PICK UP WHERE YOU LEFT OFF</span><h3>Recent conversations</h3></div><Link className="text-link" to="/history">See history <ArrowRight size={15} /></Link></div>
      {loading ? <div className="loading-skeleton"><span /><span /><span /></div> : data?.recentQuestions.length ? <div className="recent-conversations">{data.recentQuestions.map((item) => { const doc = typeof item.document === 'string' ? null : item.document; return <Link to={doc?.id || doc?._id ? `/documents/${doc.id ?? doc._id}` : '/history'} className="recent-convo" key={entityId(item)}><span className="convo-spark"><Sparkles size={15} /></span><span className="convo-copy"><b>{item.question}</b><small>{doc?.name ?? 'Document'} <span>·</span> {shortTime(item.createdAt)}</small></span><ArrowRight size={15} className="recent-arrow" /></Link>; })}</div> : <div className="empty-mini"><div className="empty-icon empty-purple"><MessageCircle size={20} /></div><b>Your next answer is one question away.</b><p>Open any document and ask about what matters.</p><Link className="text-link" to="/documents">Browse documents <ArrowRight size={14} /></Link></div>}
    </section></div>

    <section className="bottom-note"><span className="bottom-note-icon"><Sparkles size={17} /></span><div><b>A note about your answers</b><p>Answers are generated from the document you select. If something is not in the file, Folio will tell you.</p></div><span className="note-leaf">✳</span></section>
    <div className="dashboard-date">Workspace activity is private to you <span>·</span> Updated {data?.recentDocuments[0] ? formatDate(data.recentDocuments[0].createdAt, { month: 'short', day: 'numeric' }) : 'just now'}</div>
  </div>;
}
