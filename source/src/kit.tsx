import type { ReactNode } from 'react'
import { ChevronLeft, Search, Sparkles } from 'lucide-react'
import { Avatar, toneOf } from './ui'

export const Page = ({ children }: { children: ReactNode }) => <main className="x-page">{children}</main>

export function Head({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return <div className="x-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="x-actions">{actions}</div>}</div>
}

export function Crumb({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <div className="x-crumb">
      {items.map((it, i) => <span key={i} className="x-row" style={{ gap: 6 }}>{i > 0 && <span>/</span>}{it.onClick ? <button type="button" onClick={it.onClick}>{i === 0 && <ChevronLeft size={15} />}{it.label}</button> : <span>{it.label}</span>}</span>)}
    </div>
  )
}

export function Panel({ title, sub, actions, children, flush, className = '' }: { title?: string; sub?: string; actions?: ReactNode; children: ReactNode; flush?: boolean; className?: string }) {
  return (
    <section className={`x-panel ${className}`}>
      {title && <header><div><h3>{title}</h3>{sub && <small>{sub}</small>}</div>{actions && <div className="x-row">{actions}</div>}</header>}
      <div className={flush ? '' : 'x-body'}>{children}</div>
    </section>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: (string | { id: string; label: string; count?: number })[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="x-tabs" role="tablist">
      {tabs.map((t) => { const o = typeof t === 'string' ? { id: t, label: t } : t; return <button type="button" role="tab" key={o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.label}{o.count !== undefined && <b>{o.count}</b>}</button> })}
    </div>
  )
}

export function Stat({ label, value, unit, note, onClick }: { label: string; value: ReactNode; unit?: string; note?: string; onClick?: () => void }) {
  const inner = <><span>{label}</span><strong>{value}{unit && <small>{unit}</small>}</strong>{note && <em>{note}</em>}</>
  return onClick ? <button type="button" className="x-stat" style={{ textAlign: 'left' }} onClick={onClick}>{inner}</button> : <div className="x-stat">{inner}</div>
}

export function Person({ name, sub, tone }: { name: string; sub?: string; tone?: string }) {
  return <div className="x-person"><Avatar name={name} tone={tone ?? toneOf(name)} /><div><strong>{name}</strong>{sub && <span>{sub}</span>}</div></div>
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <label className="x-search"><Search size={15} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></label>
}

export function Chip({ on, onClick, children }: { on?: boolean; onClick?: () => void; children: ReactNode }) {
  return <button type="button" className={`x-chip ${on ? 'on' : ''}`} onClick={onClick}>{children}</button>
}

export function Notice({ tone, children }: { tone?: 'ai' | 'warn' | 'ok'; children: ReactNode }) {
  return <div className={`x-notice ${tone ?? ''}`}>{tone === 'ai' && <Sparkles size={16} style={{ flex: '0 0 auto', marginTop: 2 }} />}<div>{children}</div></div>
}

export function Meter({ value, tone }: { value: number; tone?: 'warn' | 'bad' }) {
  return <div className={`x-bar ${tone ?? ''}`}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
}

export const stageTone = (stage: string) => /합격|수락/.test(stage) ? 'indigo' : /불합격|철회|거절/.test(stage) ? 'danger' : 'neutral'
