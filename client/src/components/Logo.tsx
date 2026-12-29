import { Sparkles } from 'lucide-react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return <div className="brand-mark"><span className="brand-icon"><Sparkles size={19} strokeWidth={2.2} /></span>{!compact && <span>folio<span className="brand-period">.</span></span>}</div>;
}
