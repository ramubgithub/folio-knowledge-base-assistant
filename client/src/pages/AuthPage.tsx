import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, FileSearch2, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Logo } from '../components/Logo';
import { ApiError } from '../lib/api';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, signIn, signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  if (user) return <Navigate to="/" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signup') await signUp(name, email, password);
      else await signIn(email, password);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';
      navigate(from, { replace: true });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSignup = mode === 'signup';
  return <div className="auth-page">
    <section className="auth-story"><div className="story-inner"><Logo /><div className="story-copy"><span className="eyebrow light-eyebrow"><Sparkles size={14} /> A calmer way to work with information</span><h1>Everything you know.<br /><span>One question away.</span></h1><p>Bring your documents together and find the answers hiding inside them.</p><div className="story-demo"><div className="demo-topline"><span className="demo-file"><FileSearch2 size={15} /> Employee handbook.pdf</span><span className="demo-ai"><span /> AI answer</span></div><p className="demo-question">“How many annual leave days do I get?”</p><div className="demo-answer"><span className="answer-mark"><Sparkles size={15} /></span><p>Your handbook includes <b>18 annual leave days</b> for each employee.</p></div><div className="demo-source"><span>Source</span><b>Employee handbook.pdf</b><span className="source-page">p. 12</span></div></div></div><div className="story-bottom"><div className="story-trust"><span><ShieldCheck size={15} /> Private workspace</span><span>✦ &nbsp;Answers grounded in your files</span></div><small>© 2026 Folio. A little more clarity, every day.</small></div></div><div className="story-orbit orbit-one" /><div className="story-orbit orbit-two" /></section>
    <section className="auth-panel"><div className="mobile-auth-logo"><Logo /></div><div className="auth-form-wrap"><span className="form-kicker">{isSignup ? 'A fresh place to think' : 'Good to have you back'}</span><h2>{isSignup ? 'Create your workspace' : 'Welcome back'}</h2><p className="auth-subtitle">{isSignup ? 'Start building your private knowledge base.' : 'Sign in to pick up where you left off.'}</p>
      <form className="auth-form" onSubmit={submit}>
        {isSignup && <label className="field-label">Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Ramu Battula" required minLength={2} maxLength={80} /></label>}
        <label className="field-label">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
        <label className="field-label">Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} required minLength={isSignup ? 8 : 1} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary auth-submit" type="submit" disabled={submitting}>{submitting ? 'Just a moment…' : isSignup ? 'Create account' : 'Sign in'} {!submitting && <ArrowRight size={17} />}</button>
      </form>
      <p className="auth-switch">{isSignup ? 'Already have a workspace?' : 'New to Folio?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link></p>
      <div className="auth-privacy"><ShieldCheck size={16} /><span>Your documents and conversations are private to your account.</span></div>
    </div><div className="auth-panel-foot"><span>Built for thoughtful work</span><span>Terms &nbsp;·&nbsp; Privacy</span></div></section>
  </div>;
}
