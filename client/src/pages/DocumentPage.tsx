import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Bot, Check, FileText, Info, MessageCircle, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { formatBytes, formatDate } from '../lib/format';
import { entityId, type Conversation, type KnowledgeDocument } from '../types';

const suggestions = ['Give me a quick summary', 'What are the key takeaways?', 'Find important dates'];

export function DocumentPage() {
  const { documentId = '' } = useParams();
  const [document, setDocument] = useState<KnowledgeDocument | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [question, setQuestion] = useState('');
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [documentResult, historyResult] = await Promise.all([
        api<{ document: KnowledgeDocument }>(`/documents/${documentId}`),
        api<{ conversations: Conversation[] }>(`/history?documentId=${encodeURIComponent(documentId)}`),
      ]);
      setDocument(documentResult.document);
      setConversations(historyResult.conversations.reverse());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open this document.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [documentId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [conversations, asking]);

  const ask = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = question.trim();
    if (!text || asking) return;
    setQuestion('');
    setPendingQuestion(text);
    setError('');
    setAsking(true);
    try {
      const result = await api<{ conversation: Conversation }>('/ask', { method: 'POST', body: JSON.stringify({ documentId, question: text }) });
      setConversations((current) => [...current, result.conversation]);
    } catch (reason) {
      setQuestion(text);
      setError(reason instanceof ApiError ? reason.message : 'Your question could not be answered. Try again.');
    } finally {
      setAsking(false);
      setPendingQuestion('');
    }
  };

  const onQuestionKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void ask();
    }
  };

  if (loading) return <div className="document-loading"><div className="loading-skeleton"><span /><span /><span /></div><div className="loading-skeleton"><span /><span /></div></div>;
  if (!document) return <div className="empty-state doc-not-found"><div className="empty-state-icon"><FileText size={23} /></div><h3>We couldn't open that document.</h3><p>{error || 'It may have been deleted or moved.'}</p><Link className="button button-secondary" to="/documents"><ArrowLeft size={16} /> Back to your library</Link></div>;

  const ordered = conversations;
  return <div className="doc-workspace-page">
    <div className="doc-breadcrumb"><Link to="/documents"><ArrowLeft size={15} /> Your library</Link><span>/</span><span>{document.name}</span></div>
    <div className="doc-workspace-heading"><div className={`doc-large-icon file-${document.extension}`}><FileText size={22} /><span>{document.extension.toUpperCase()}</span></div><div className="doc-heading-copy"><span className="section-eyebrow">DOCUMENT WORKSPACE</span><h2>{document.name}</h2><div className="doc-heading-meta"><span>Added {formatDate(document.createdAt)}</span><span className="meta-dot" /><span>{document.wordCount.toLocaleString()} words</span><span className="meta-dot" /><span>{formatBytes(document.size)}</span></div></div><button className={`button ${showPreview ? 'button-secondary' : 'button-quiet'} preview-toggle`} onClick={() => setShowPreview(!showPreview)}><Info size={16} /> {showPreview ? 'Hide preview' : 'Preview file'}</button></div>
    {showPreview && <section className="document-preview"><div className="preview-title"><span><FileText size={16} /> Extracted text preview</span><span>{document.pageCount ? `${document.pageCount} pages` : 'Text content'}</span></div><div className="preview-body">{document.extension === 'md' ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{document.extractedText ?? ''}</ReactMarkdown> : <pre>{document.extractedText}</pre>}</div></section>}

    <div className="chat-layout"><section className="chat-panel"><div className="chat-panel-top"><div className="chat-panel-title"><span className="ai-orb"><Sparkles size={18} /></span><div><b>Ask this document</b><small>Answers grounded in this file</small></div></div><span className="grounded-pill"><span /> DOCUMENT GROUNDED</span></div>
      <div className="chat-messages">{ordered.length === 0 && <div className="chat-empty"><div className="chat-empty-art"><div className="chat-empty-orbit" /><span><Sparkles size={24} /></span></div><span className="section-eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span><h3>What would you like to know?</h3><p>Ask a question about <b>{document.name}</b>. Folio will look through the document and bring back the relevant details.</p><div className="suggestion-list">{suggestions.map((prompt) => <button key={prompt} onClick={() => setQuestion(prompt)}><span><Sparkles size={14} /></span>{prompt}<ArrowUp size={14} /></button>)}</div></div>}
        {ordered.map((item) => <div className="chat-turn" key={entityId(item)}><div className="chat-question"><span className="question-avatar">You</span><div><span className="message-label">YOUR QUESTION</span><p>{item.question}</p></div><time>{formatDate(item.createdAt, { hour: 'numeric', minute: '2-digit' })}</time></div><div className="chat-answer"><span className="answer-avatar"><Sparkles size={16} /></span><div className="answer-content"><div className="answer-label"><span><Bot size={14} /> FOLIO ANSWER</span><span className={`provider-label ${item.provider === 'local' ? 'provider-local' : ''}`}>{item.provider === 'local' ? 'LOCAL SEARCH' : 'AI RESPONSE'}</span></div><div className="markdown-answer"><ReactMarkdown remarkPlugins={[remarkGfm]}>{item.answer}</ReactMarkdown></div><div className="answer-source"><span className="source-check"><Check size={12} /></span><span>Based on this document</span><span>·</span><b>{document.name}</b></div></div></div></div>)}
        {asking && <div className="chat-turn"><div className="chat-question"><span className="question-avatar">You</span><div><span className="message-label">YOUR QUESTION</span><p>{pendingQuestion}</p></div></div><div className="chat-answer"><span className="answer-avatar"><Sparkles size={16} /></span><div className="answer-content"><div className="answer-label"><span><Bot size={14} /> FOLIO IS READING</span></div><div className="thinking-dots"><i /><i /><i /></div></div></div></div>}
        <div ref={endRef} />
      </div>
      {error && <div className="chat-error" role="alert">{error}</div>}
      <form className="chat-composer" onSubmit={(event) => void ask(event)}><textarea aria-label="Ask a question about this document" placeholder="Ask anything about this document…" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={onQuestionKeyDown} maxLength={2000} rows={1} /><div className="composer-footer"><span><span className="composer-lock">⌑</span> Answers stay grounded in this file</span><div><span className="enter-hint">↵ to send</span><button className="send-button" type="submit" disabled={!question.trim() || asking} aria-label="Send question"><ArrowUp size={18} /></button></div></div></form>
    </section>
    <aside className="doc-aside"><section className="aside-card"><div className="aside-card-heading"><span className="section-eyebrow">ABOUT THIS FILE</span><span className="aside-lock">⌑ PRIVATE</span></div><div className="aside-doc"><div className={`aside-file-icon file-${document.extension}`}><FileText size={19} /></div><div><b>{document.name}</b><span>{document.extension.toUpperCase()} document</span></div></div><div className="aside-stats"><div><span>Words</span><b>{document.wordCount.toLocaleString()}</b></div><div><span>File size</span><b>{formatBytes(document.size)}</b></div>{document.pageCount && <div><span>Pages</span><b>{document.pageCount}</b></div>}</div><div className="aside-added"><span>Added to Folio</span><b>{formatDate(document.createdAt)}</b></div><button className="aside-preview" onClick={() => setShowPreview(!showPreview)}><Info size={15} /> {showPreview ? 'Close extracted text' : 'View extracted text'} <ArrowRight size={14} /></button></section>
      <section className="aside-tip"><span className="tip-icon"><MessageCircle size={17} /></span><div><b>Get more from your file</b><p>Ask for a summary, a list of key dates, or a detail you are trying to find.</p></div></section>
      <div className="chat-count"><span className="chat-count-dot" /> {conversations.length} {conversations.length === 1 ? 'question' : 'questions'} asked about this file</div></aside></div>
  </div>;
}
