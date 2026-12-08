'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { COLORS, groupOf } from '@/lib/money'

const P = {
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M19 12H5M11 6l-6 6 6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8v4M12 16h.01',
  calendar: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18',
  search: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.35-4.35',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c7 0 11 7 11 7a18 18 0 0 1-3.2 4M6.6 6.6C3.4 8.6 1 12 1 12s4 7 11 7c1.8 0 3.4-.4 4.8-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  backspace: 'M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM18 9l-6 6M12 9l6 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
  wallet: 'M6 6h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM16 13h2M5 6l11-3v3',
  down: 'M12 5v14M6 13l6 6 6-6',
  up: 'M12 19V5M6 11l6-6 6 6',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  tag: 'M3 12.6V4a1 1 0 0 1 1-1h8.6a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.6 8.6a1 1 0 0 1-1.4 0L3.3 13.3a1 1 0 0 1-.3-.7z',
  receipt: 'M5.5 3h13v18l-2.17-1.5L14.17 21 12 19.5 9.83 21 7.67 19.5 5.5 21zM9 8h6M9 12h6',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11',
}

export function Icon({ name, size = 20, stroke = 2, fill = false, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', ...style }}><path d={P[name]} /></svg>
  )
}

export const colorOf = c => COLORS[c] || COLORS.amber
export const Dot = ({ color, size = 8 }) => <span className="dot" style={{ width: size, height: size, background: colorOf(color).dot }} />

// Tag chip in its group's colour. `on` adds the selected ring and a tick.
export function Chip({ name, color, small, on, onClick, label, children }) {
  const c = colorOf(color), Tag = onClick ? 'button' : 'span'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} aria-pressed={onClick ? !!on : undefined}
      className={`chip${small ? ' small' : ''}${onClick ? ' tap' : ''}${on ? ' on' : ''}`} style={{ background: c.bg, color: c.fg }}>
      {!small && (on ? <Icon name="check" size={16} stroke={2.5} /> : <Dot color={color} />)}
      <span>{label ?? name}</span>{children}
    </Tag>
  )
}

export function Header({ title, sub, back, right }) {
  return (
    <header className={back ? 'head bar' : 'head'}>
      {back && <Link href={back} aria-label="Back" className="round"><Icon name="back" /></Link>}
      <div style={{ minWidth: 0 }}>
        {sub && <p className="label">{sub}</p>}
        <h1 className="h1">{title}</h1>
      </div>
      {right}
    </header>
  )
}

const TABS = [['/', 'Home', 'home'], ['/tags', 'Tags', 'tag'], ['/history', 'History', 'receipt']]
export function TabBar() {
  const path = usePathname()
  const on = href => (href === '/' ? path === '/' : path.startsWith(href) || (href === '/tags' && path.startsWith('/g/')))
  return (
    <div className="tabwrap">
      <nav aria-label="Primary navigation" className="tabbar">
        {TABS.map(([href, label, icon]) => (
          <Link key={href} href={href} className="tab" aria-current={on(href) ? 'page' : undefined}>
            <Icon name={icon} size={24} fill={on(href)} /><span>{label}</span>
          </Link>
        ))}
      </nav>
      <Link href="/add" aria-label="Add expense" className="fab"><Icon name="plus" size={28} /></Link>
    </div>
  )
}

// Bottom sheet over a dimmed backdrop; tap outside or Escape closes it.
export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-wrap" onKeyDown={e => e.key === 'Escape' && onClose()}>
      <button type="button" aria-label="Close" className="backdrop" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className="sheet">
        <div className="grip" />
        <div className="between"><h2 className="h2">{title}</h2>
          <button type="button" aria-label="Close" className="round raised" onClick={onClose} autoFocus><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  )
}

// Every tag, grouped under its group header (Add screen sheet and bulk rows).
export function TagGrid({ tags, value, onPick }) {
  const groups = {}
  for (const t of [...tags].sort((a, b) => a.name.localeCompare(b.name))) (groups[groupOf(t.name)] ||= []).push(t)
  return (
    <div className="wrap" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
      {Object.entries(groups).map(([g, list], i) => (
        <div key={g} style={{ display: 'contents' }}>
          <div className="row label" style={{ width: '100%', gap: 8, marginTop: i ? 8 : 0 }}><Dot color={list[0].color} />{g}</div>
          {list.map(t => <Chip key={t.id} name={t.name} color={t.color} on={t.id === value} onClick={() => onPick(t)} />)}
        </div>
      ))}
    </div>
  )
}

export const Seg = ({ options, value, onChange, label }) => (
  <div role="group" aria-label={label} className="seg" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
    {options.map(o => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
  </div>
)
