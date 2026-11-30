import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, MoreHorizontal, X } from 'lucide-react'

export function Button({
  children, variant = 'secondary', className = '', onClick, ariaLabel, disabled, title, type = 'button',
}: {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  className?: string
  onClick?: (e: React.MouseEvent) => void
  ariaLabel?: string
  disabled?: boolean
  title?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} className={`btn btn-${variant} ${className} ${disabled ? 'disabled-button' : ''}`} onClick={disabled ? undefined : onClick} aria-label={ariaLabel} title={title} disabled={disabled}>
      {children}
    </button>
  )
}

import profilePhoto from './assets/profile.png'
export function Avatar({ name, tone = 'indigo' }: { name: string; tone?: string }) {
  if (name === '최유진') return <div className={`avatar avatar-${tone} avatar-photo`}><img src={profilePhoto} alt={name} /></div>
  return <div className={`avatar avatar-${tone}`}>{name.slice(-2)}</div>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

const TONES = ['mint', 'blue', 'peach', 'lavender']
export const toneOf = (name: string) => TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length]

export function Modal({ title, subtitle, onClose, children, actions, wide }: {
  title: string; subtitle?: string; onClose: () => void; children: ReactNode; actions?: ReactNode; wide?: boolean
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="confirm-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`schedule-modal card tf-modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="schedule-modal-head">
          <div><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</div>
          <button type="button" onClick={onClose} aria-label="닫기"><X size={18} /></button>
        </div>
        <div className="tf-modal-body">{children}</div>
        {actions && <div className="schedule-modal-actions">{actions}</div>}
      </div>
    </div>
  )
}

export function Confirm({ title, text, confirmLabel = '확인', onConfirm, onClose, tone }: {
  title: string; text: ReactNode; confirmLabel?: string; onConfirm: () => void; onClose: () => void; tone?: 'danger'
}) {
  return (
    <div className="confirm-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="confirm-modal card">
        <div className="confirm-alert"><Check size={22} /></div>
        <strong>{title}</strong>
        <p>{text}</p>
        <div><Button variant="secondary" onClick={onClose}>취소</Button><Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button></div>
      </div>
    </div>
  )
}

export function Drawer({ title, badge, onClose, children }: { title: string; badge?: ReactNode; onClose: () => void; children: ReactNode }) {
  return (
    <div className="evidence-overlay" onClick={onClose}>
      <aside className="assignment-evidence" onClick={(e) => e.stopPropagation()}>
        <div className="evidence-drawer-head"><div>{badge}<strong>{title}</strong></div><button type="button" onClick={onClose} aria-label="닫기"><X size={18} /></button></div>
        {children}
      </aside>
    </div>
  )
}

export function Select({ value, options, onChange, placeholder, className = '' }: {
  value: string; options: (string | { value: string; label: string })[]; onChange: (v: string) => void; placeholder?: string; className?: string
}) {
  return (
    <div className={`select-input tf-select ${className}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} />
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)}><span /></button>
}

export function Checkbox({ checked, onChange, small }: { checked: boolean; onChange: (v: boolean) => void; small?: boolean }) {
  return (
    <span role="checkbox" aria-checked={checked} tabIndex={0} className={`fake-checkbox ${checked ? 'checked' : ''}`}
      onClick={(e) => { e.stopPropagation(); onChange(!checked) }}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); onChange(!checked) } }}>
      {checked && <Check size={small ? 11 : 12} />}
    </span>
  )
}

export function Segmented({ values, selected, onChange }: { values: string[]; selected: string; onChange: (v: string) => void }) {
  return <div className="segmented">{values.map((v) => <button type="button" key={v} className={selected === v ? 'active' : ''} onClick={() => onChange(v)}>{v}</button>)}</div>
}

export function MoreMenu({ items, label = '더보기' }: { items: { label: string; onClick: () => void; danger?: boolean }[]; label?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div className="tf-menu-wrap" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="more-button" aria-label={label} onClick={() => setOpen(!open)}><MoreHorizontal size={19} /></button>
      {open && <div className="tf-menu">{items.map((i) => <button type="button" key={i.label} className={i.danger ? 'danger' : ''} onClick={() => { setOpen(false); i.onClick() }}>{i.label}</button>)}</div>}
    </div>
  )
}

export function Bar({ value, className = '', tone }: { value: number; className?: string; tone?: string }) {
  return <i className={`${className} ${tone ?? ''}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="tf-empty"><strong>{title}</strong>{text && <span>{text}</span>}{action}</div>
}

export function Field({ label, children, span, required }: { label: string; children: ReactNode; span?: boolean; required?: boolean }) {
  return <label className={span ? 'span-two' : ''}><span>{label}{required && <em> *</em>}</span>{children}</label>
}

export function Toasts({ items }: { items: { id: number; text: string }[] }) {
  return <div className="tf-toasts" aria-live="polite">{items.map((t) => <div key={t.id} className="tf-toast"><Check size={15} />{t.text}</div>)}</div>
}

export function TagInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState('')
  const add = () => { const t = text.trim(); if (t && !values.includes(t)) onChange([...values, t]); setText('') }
  return (
    <div className="tf-taginput">
      {values.map((v) => <span key={v}>{v}<button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`${v} 삭제`}><X size={11} /></button></span>)}
      <input value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} onBlur={add} />
    </div>
  )
}

export const fmtWon = (n: number) => n.toLocaleString('ko-KR') + '원'

export function FilterMenu({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div className="tf-menu-wrap" ref={ref}>
      <button type="button" className="filter-button" style={value ? { color: 'var(--text-strong)', borderColor: 'var(--primary)' } : undefined} onClick={() => setOpen(!open)}>{value || label}<ChevronDown size={13} /></button>
      {open && <div className="tf-menu" style={{ right: 'auto', left: 0 }}>
        <button type="button" onClick={() => { setOpen(false); onChange('') }}>전체</button>
        {options.map((o) => <button type="button" key={o} onClick={() => { setOpen(false); onChange(o) }}>{o}{o === value ? ' ✓' : ''}</button>)}
      </div>}
    </div>
  )
}
