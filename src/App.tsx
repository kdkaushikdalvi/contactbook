import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { BriefcaseBusiness, Check, Ellipsis, Plus, Trash2, Users, X, Download, RefreshCw, Moon, Sun, Menu, MessageSquare, ArrowLeft, Phone, Pencil, Folder, FolderPlus, Pin, PinOff, House, ChevronDown as Eye, ChevronUp as EyeOff, Star, ChevronDown } from 'lucide-react'

type Contact = { id: string; name: string; phone: string; description?: string; company?: string; color: string; favorite: boolean; groupIds?: string[]; contactCount?: number }
type Sort = 'most' | 'az' | 'za' | 'recent' | 'manual'
const sortOptions: { id: Sort; label: string }[] = [
  { id: 'most', label: 'Most contacted' },
  { id: 'az', label: 'Name A–Z' },
  { id: 'za', label: 'Name Z–A' },
  { id: 'recent', label: 'Recently added' },
  { id: 'manual', label: 'Custom order' },
]
type Group = { id: string; name: string; pinned: boolean; createdAt: number }
/** 'all' or a group id */
type Filter = string
const readJSON = <T,>(key: string, fallback: T): T => {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as T : fallback }
  catch { return fallback }
}
const readDefaultGroup = () => {
  const id = localStorage.getItem('people-default-group')
  return id && readJSON<Group[]>('people-groups', []).some(group => group.id === id) ? id : null
}
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> }
const colors = ['bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700', 'bg-emerald-100 text-emerald-700', 'bg-pink-100 text-pink-700']
const avatarDark: Record<string, string> = {
  'bg-sky-100 text-sky-700': 'dark:bg-sky-500/15 dark:text-sky-300',
  'bg-violet-100 text-violet-700': 'dark:bg-violet-500/15 dark:text-violet-300',
  'bg-orange-100 text-orange-700': 'dark:bg-orange-500/15 dark:text-orange-300',
  'bg-emerald-100 text-emerald-700': 'dark:bg-emerald-500/15 dark:text-emerald-300',
  'bg-pink-100 text-pink-700': 'dark:bg-pink-500/15 dark:text-pink-300',
}
const avatar = (color: string) => `${color} ${avatarDark[color] ?? ''}`
type Theme = 'dark' | 'light'
const themeColors: Record<Theme, string> = { dark: '#0f1014', light: '#f7f8fa' }
const telHref = (phone: string) => phone.replace(/[^\d+]/g, '')
const WhatsAppIcon = ({ size = 13 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path transform="translate(7.2 7.2) scale(0.4)" strokeWidth="4.5" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
const QuickActions = ({ phone, name, onUse, layout = 'row' }: { phone: string; name: string; onUse: () => void; layout?: 'row' | 'column' | 'footer' }) => {
  const stop = (event: { stopPropagation: () => void }) => { event.stopPropagation(); onUse() }
  const cls = layout === 'footer' ? 'grid size-9 place-items-center rounded-lg border border-(--border) hover:bg-(--hover)' : layout === 'column' ? 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] hover:bg-(--hover)' : 'grid size-7 place-items-center rounded-md hover:bg-(--hover)'
  const label = (text: string) => layout === 'column' ? <span>{text}</span> : null
  return <div className={layout === 'column' ? 'flex flex-col gap-1' : layout === 'footer' ? 'flex flex-row-reverse items-center gap-2' : 'flex items-center'}>
    <a href={`tel:${telHref(phone)}`} onClick={stop} aria-label={`Call ${name}`} title="Call" className={`${cls} text-(--text-4) hover:text-(--accent)`}><Phone size={14}/>{label('Call')}</a>
    <a href={`sms:${telHref(phone)}`} onClick={stop} aria-label={`Text ${name}`} title="Text" className={`${cls} text-(--text-4) hover:text-(--accent)`}><MessageSquare size={14}/>{label('Text')}</a>
    <a href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" onClick={stop} aria-label={`WhatsApp ${name}`} title="WhatsApp" className={`${cls} text-(--text-4) hover:text-(--accent)`}><WhatsAppIcon size={14}/>{label('WhatsApp')}</a>
  </div>
}
/** Default data shown on first visit, before anything is saved. */
const seedGroups: Group[] = [{ id: 'dct', name: 'DC&T', pinned: false, createdAt: 0 }]
const seedContacts: Contact[] = [
  ['Adarsh Yadav', '83689 89212'],
  ['Dharmendra Sir 1', '98117 57566'],
  ['Dharmendra Sir 2', '70588 81752'],
  ['Tejas HR', '85302 06181'],
  ['Vikrant Achrekar', '+91 90965 52365'],
].map(([name, phone], index) => ({ id: `seed-${index + 1}`, name, phone, color: colors[index % colors.length], favorite: false, groupIds: ['dct'] }))
const initials = (name: string) => name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()

function App() {
  const [contacts, setContacts] = useState<Contact[]>(() => readJSON<Contact[]>('people-contacts', seedContacts))
  const [groups, setGroups] = useState<Group[]>(() => readJSON<Group[]>('people-groups', seedGroups))
  const [defaultGroupId, setDefaultGroupId] = useState<string | null>(readDefaultGroup)
  const [defaultContactId, setDefaultContactId] = useState<string | null>(() => {
    const id = localStorage.getItem('people-default-contact')
    return id && readJSON<Contact[]>('people-contacts', []).some(contact => contact.id === id) ? id : null
  })
  const [groupMenu, setGroupMenu] = useState<string | null>(null)
  const [groupName, setGroupName] = useState('')
  const [newContactGroups, setNewContactGroups] = useState<string[]>([])
  useEffect(() => {
    if (!groupMenu) return
    const onDown = (event: MouseEvent) => { if (!(event.target as Element).closest('[data-group-menu]')) setGroupMenu(null) }
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setGroupMenu(null) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [groupMenu])
  const [theme, setTheme] = useState<Theme>(() => {
    try { return localStorage.getItem('people-theme') === 'light' ? 'light' : 'dark' }
    catch { return 'dark' }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme])
    try { localStorage.setItem('people-theme', theme) } catch { /* storage unavailable */ }
  }, [theme])
  const toggleTheme = () => setTheme(current => current === 'dark' ? 'light' : 'dark')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setSidebarOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen])
  const closeSidebar = () => setSidebarOpen(false)
  const [filter, setFilter] = useState<Filter>(() => {
    const saved = localStorage.getItem('people-filter')
    if (saved === 'all') return saved
    if (saved && readJSON<Group[]>('people-groups', []).some(group => group.id === saved)) return saved
    return readDefaultGroup() ?? 'all'
  })
  useEffect(() => { localStorage.setItem('people-filter', filter) }, [filter])
  const [sort, setSort] = useState<Sort>(() => { const saved = localStorage.getItem('people-sort'); return sortOptions.some(o => o.id === saved) ? saved as Sort : 'az' })
  useEffect(() => { localStorage.setItem('people-sort', sort) }, [sort])
  /** Live drag state for rendering: which card, where it started, where it would land, and how far it has moved. */
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dy: number; size: number; settling: boolean } | null>(null)
  /** Layout measured at drag start, plus the latest values, so pointer moves never read stale state. */
  const dragRef = useRef<{ id: string; from: number; to: number; dy: number; startY: number; startScroll: number; centers: number[]; heights: number[]; gap: number } | null>(null)
  const [page, setPage] = useState<'list' | 'contact' | 'group' | 'manage-groups'>('list')
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [description, setDescription] = useState('')
  const [expandedContactId, setExpandedContactId] = useState<string | null>(null)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)
  const [notice, setNotice] = useState('')
  const [isInstalled, setIsInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)))
  useEffect(() => {
    const handleInstallPrompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPrompt) }
    const handleInstalled = () => { setIsInstalled(true); setInstallPrompt(null); setNotice('People is installed and ready to use.') }
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', handleInstallPrompt); window.removeEventListener('appinstalled', handleInstalled) }
  }, [])
  const save = (next: Contact[]) => { setContacts(next); localStorage.setItem('people-contacts', JSON.stringify(next)) }
  const saveGroups = (next: Group[]) => { setGroups(next); localStorage.setItem('people-groups', JSON.stringify(next)) }
  const updateDefaultGroup = (id: string | null) => {
    setDefaultGroupId(id)
    if (id) localStorage.setItem('people-default-group', id)
    else localStorage.removeItem('people-default-group')
  }
  const toggleDefaultContact = (id: string) => {
    const next = defaultContactId === id ? null : id
    setDefaultContactId(next)
    if (next) localStorage.setItem('people-default-contact', next)
    else localStorage.removeItem('people-default-contact')
    setGroupMenu(null)
  }
  const sortedGroups = useMemo(() => [...groups].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.name.localeCompare(b.name)), [groups])
  const activeGroup = groups.find(group => group.id === filter) ?? null
  const groupCount = (id: string) => contacts.filter(contact => contact.groupIds?.includes(id)).length
  const filtered = useMemo(() => contacts.filter(contact => filter === 'all' || contact.groupIds?.includes(filter)).sort((a, b) => {
    const byName = a.name.localeCompare(b.name)
    if (sort === 'za') return -byName
    if (sort === 'most') return (b.contactCount ?? 0) - (a.contactCount ?? 0) || byName
    if (sort === 'recent') return contacts.indexOf(b) - contacts.indexOf(a)
    if (sort === 'manual') return contacts.indexOf(a) - contacts.indexOf(b)
    return byName
  }), [contacts, filter, sort])
  const reorderContact = (sourceId: string, to: number) => {
    const from = filtered.findIndex(contact => contact.id === sourceId)
    if (from < 0 || to < 0 || to >= filtered.length || from === to) return
    const reordered = [...filtered]
    const [moved] = reordered.splice(from, 1)
    reordered.splice(to, 0, moved)
    const visibleIds = new Set(reordered.map(contact => contact.id))
    let index = 0
    save(contacts.map(contact => visibleIds.has(contact.id) ? reordered[index++] : contact))
    setSort('manual')
  }
  const settleMs = 220
  const dragEase = `transform ${settleMs}ms cubic-bezier(.2,.8,.2,1)`
  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, contactId: string) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (dragRef.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const rects = [...document.querySelectorAll<HTMLElement>('[data-contact-id]')].map(card => card.getBoundingClientRect())
    const from = filtered.findIndex(contact => contact.id === contactId)
    if (from < 0 || rects.length !== filtered.length) return
    const gap = rects.length > 1 ? rects[1].top - rects[0].bottom : 12
    const heights = rects.map(rect => rect.height)
    dragRef.current = { id: contactId, from, to: from, dy: 0, startY: event.clientY, startScroll: window.scrollY, centers: rects.map(rect => rect.top + window.scrollY + rect.height / 2), heights, gap }
    setDrag({ id: contactId, from, to: from, dy: 0, size: heights[from] + gap, settling: false })
  }
  const moveDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current
    if (!current) return
    event.preventDefault()
    if (event.clientY < 80) window.scrollBy(0, -10)
    else if (event.clientY > window.innerHeight - 80) window.scrollBy(0, 10)
    const dy = event.clientY - current.startY + window.scrollY - current.startScroll
    const center = current.centers[current.from] + dy
    let to = current.from
    for (let i = current.from + 1; i < current.centers.length; i++) if (center > current.centers[i]) to = i
    for (let i = current.from - 1; i >= 0; i--) if (center < current.centers[i]) to = i
    current.dy = dy; current.to = to
    setDrag(prev => prev && { ...prev, dy, to })
  }
  const endDrag = (cancelled = false) => {
    const current = dragRef.current
    if (!current) return
    const { id, from, heights, gap } = current
    const to = cancelled ? from : current.to
    // Glide the card into its new slot, then commit the order with transitions off so nothing jumps.
    let offset = 0
    if (to > from) for (let i = from + 1; i <= to; i++) offset += heights[i] + gap
    else for (let i = to; i < from; i++) offset -= heights[i] + gap
    setDrag(prev => prev && { ...prev, to, dy: offset, settling: true })
    window.setTimeout(() => {
      dragRef.current = null
      if (to !== from) reorderContact(id, to)
      setDrag(null)
    }, settleMs)
  }
  const cardStyle = (index: number, contactId: string): CSSProperties | undefined => {
    if (!drag) return undefined
    if (contactId === drag.id) return { position: 'relative', zIndex: 20, transform: `translateY(${drag.dy}px) scale(${drag.settling ? 1 : 1.03})`, transition: drag.settling ? `${dragEase}, box-shadow ${settleMs}ms` : 'box-shadow 150ms', boxShadow: drag.settling ? undefined : '0 18px 40px #00000059, 0 4px 12px #00000033' }
    const shift = drag.from < drag.to && index > drag.from && index <= drag.to ? -drag.size : drag.from > drag.to && index >= drag.to && index < drag.from ? drag.size : 0
    return { transform: shift ? `translateY(${shift}px)` : 'translateY(0)', transition: dragEase }
  }
  const markContacted = (id: string) => save(contacts.map(contact => contact.id === id ? { ...contact, contactCount: (contact.contactCount ?? 0) + 1 } : contact))
  const title = activeGroup?.name ?? 'All'
  const resetForm = () => { setPage('list'); setEditingId(null); setEditingGroupId(null); setName(''); setPhone(''); setDescription(''); setNewContactGroups([]); setGroupName('') }
  useEffect(() => {
    const onPop = () => resetForm()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openPage = (next: 'contact' | 'group' | 'manage-groups') => {
    if (page === 'list') window.history.pushState({ page: next }, '')
    else window.history.replaceState({ page: next }, '')
    setPage(next); setSidebarOpen(false); setGroupMenu(null); window.scrollTo(0, 0)
  }
  const showForm = () => openPage('contact')
  const openGroupPage = () => { setEditingGroupId(null); setGroupName(''); openPage('group') }
  const openManageGroups = () => openPage('manage-groups')
  const openEditGroup = (group: Group) => { setEditingGroupId(group.id); setGroupName(group.name); openPage('group') }
  const closeForm = () => { if (window.history.state?.page) window.history.back(); else resetForm() }
  const openAddContact = () => {
    const preset = activeGroup?.id ?? defaultGroupId
    setEditingId(null); setName(''); setPhone(''); setDescription('')
    setNewContactGroups(preset ? [preset] : [])
    showForm()
  }
  const openEditContact = (contact: Contact) => {
    setEditingId(contact.id); setName(contact.name); setPhone(contact.phone); setDescription(contact.description ?? '')
    setNewContactGroups(contact.groupIds ?? [])
    showForm()
  }
  const addContact = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    const fields = { name: name.trim(), phone: phone.trim(), description: description.trim(), groupIds: newContactGroups }
    if (editingId) {
      save(contacts.map(contact => contact.id === editingId ? { ...contact, ...fields } : contact))
    } else {
      save([...contacts, { id: crypto.randomUUID(), ...fields, color: colors[contacts.length % colors.length], favorite: false }])
    }
    closeForm()
  }
  const createGroup = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = groupName.trim()
    if (!trimmed) return
    if (groups.some(group => group.id !== editingGroupId && group.name.toLowerCase() === trimmed.toLowerCase())) { setNotice(`A group named �${trimmed}� already exists.`); return }
    if (editingGroupId) { saveGroups(groups.map(group => group.id === editingGroupId ? { ...group, name: trimmed } : group)); closeForm(); return }

    const group: Group = { id: crypto.randomUUID(), name: trimmed, pinned: false, createdAt: Date.now() }
    saveGroups([...groups, group])
    setFilter(group.id); closeForm()
  }
  const togglePin = (id: string) => { saveGroups(groups.map(group => group.id === id ? { ...group, pinned: !group.pinned } : group)); setGroupMenu(null) }
  const toggleDefault = (id: string) => { updateDefaultGroup(defaultGroupId === id ? null : id); setGroupMenu(null) }
  const deleteGroup = (id: string) => {
    const group = groups.find(g => g.id === id)
    setGroupMenu(null)
    if (!group || !window.confirm(`Delete the group “${group.name}”? The contacts in it will be kept.`)) return
    saveGroups(groups.filter(g => g.id !== id))
    save(contacts.map(contact => contact.groupIds?.includes(id) ? { ...contact, groupIds: contact.groupIds.filter(g => g !== id) } : contact))
    if (defaultGroupId === id) updateDefaultGroup(null)
    if (filter === id) setFilter('all')
  }
  const moveContact = (contactId: string, groupId: string | null) => save(contacts.map(contact => contact.id === contactId ? { ...contact, groupIds: groupId ? [groupId] : [] } : contact))
  const deleteEditing = () => { if (!editingId) return; save(contacts.filter(c => c.id !== editingId)); if (defaultContactId === editingId) toggleDefaultContact(editingId); closeForm() }
  const chip = (active: boolean) => `flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${active ? 'border-(--accent-border) bg-(--accent-soft) text-(--accent-text)' : 'border-(--border) text-(--text-3) hover:bg-(--hover)'}`
  const installApp = async () => {
    if (isInstalled) { setNotice('People is already installed on this device.'); return }
    if (!installPrompt) { setNotice('To install, open your browser menu and choose “Install app” or “Add to Home Screen”.'); return }
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    setNotice(choice.outcome === 'accepted' ? 'Installing People…' : 'Install was cancelled.')
    setInstallPrompt(null)
  }
  const clearCache = async () => {
    try {
      if ('caches' in window) await Promise.all((await caches.keys()).filter(key => key.startsWith('people-app-')).map(key => caches.delete(key)))
      setNotice('Refreshing…')
      window.setTimeout(() => window.location.reload(), 500)
    } catch {
      setNotice('Could not refresh. Please try again.')
    }
  }

  return <div className="min-h-screen bg-(--app-bg) text-(--text)">
    {sidebarOpen && <div aria-hidden="true" onClick={closeSidebar} className="fixed inset-0 z-30 bg-[#15152266] lg:hidden"/>}
    <aside aria-label="Sidebar" className={`fixed inset-y-0 left-0 z-40 flex w-[264px] max-w-[85vw] flex-col overflow-y-auto border-r border-(--border) bg-(--surface) px-4 py-6 transition-transform duration-200 lg:z-10 lg:w-[244px] lg:translate-x-0 ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
      <div className="mb-6 flex items-center justify-end lg:hidden"><button onClick={closeSidebar} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-(--text-3) hover:bg-(--hover) lg:hidden"><X size={17}/></button></div>
      <div className="mb-2 flex items-center justify-between px-2"><span className="text-[10px] font-semibold uppercase tracking-[1.15px] text-(--text-4)">Groups</span><button onClick={openGroupPage} aria-label="Create group" title="Create group" className="grid size-7 place-items-center rounded-md text-(--text-4) hover:bg-(--hover) hover:text-(--text-2)"><Plus size={15}/></button></div>
      <button onClick={() => { setFilter('all'); closeSidebar() }} aria-current={filter === 'all' ? 'page' : undefined} className={`mb-1 flex w-full items-center gap-3 rounded-lg py-2.5 pl-3 pr-10 text-left text-[13px] ${filter === 'all' ? 'bg-(--accent-soft) font-medium text-(--accent-text)' : 'text-(--text-3) hover:bg-(--hover)'}`}><Folder size={16} className="shrink-0"/><span className="min-w-0 truncate">All</span><span className="ml-auto shrink-0 text-[11px] text-(--text-4)">{contacts.length}</span></button>
      {sortedGroups.length === 0 && <button onClick={openGroupPage} className="flex w-full items-center gap-3 rounded-lg border border-dashed border-(--border) px-3 py-2.5 text-left text-[12px] text-(--text-4) hover:bg-(--hover) hover:text-(--text-2)"><FolderPlus size={16}/> Create group</button>}
      {sortedGroups.map(group => <div key={group.id} data-group-menu className="relative mb-1">
        <button onClick={() => { setFilter(group.id); closeSidebar() }} className={`flex w-full items-center gap-3 rounded-lg py-2.5 pl-3 pr-10 text-left text-[13px] ${filter === group.id ? 'bg-(--accent-soft) font-medium text-(--accent-text)' : 'text-(--text-3) hover:bg-(--hover)'}`}>
          {group.pinned ? <Pin size={16} className="shrink-0"/> : <Folder size={16} className="shrink-0"/>}
          <span className="min-w-0 truncate">{group.name}</span>
          {defaultGroupId === group.id && <span title="Default group" className="shrink-0 rounded bg-(--muted) px-1 py-px text-[9px] font-medium uppercase tracking-wide text-(--text-3)">Default</span>}
          <span className="ml-auto shrink-0 text-[11px] text-(--text-4)">{groupCount(group.id)}</span>
        </button>
        <button onClick={() => setGroupMenu(groupMenu === group.id ? null : group.id)} aria-label={`Options for ${group.name}`} aria-haspopup="menu" aria-expanded={groupMenu === group.id} className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-(--text-4) hover:bg-(--muted) hover:text-(--text-2)"><Ellipsis size={15}/></button>
        {groupMenu === group.id && <div role="menu" className="absolute right-1 top-full z-50 mt-1 w-48 rounded-lg border border-(--border) bg-(--surface) p-1 shadow-xl">
          <button role="menuitem" onClick={() => togglePin(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[11px] text-(--text-2) hover:bg-(--hover)">{group.pinned ? <><PinOff size={14}/> Unpin group</> : <><Pin size={14}/> Pin to top</>}</button>
          <button role="menuitem" onClick={() => toggleDefault(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[11px] text-(--text-2) hover:bg-(--hover)"><House size={14}/> {defaultGroupId === group.id ? 'Remove as default' : 'Make default'}</button>
          <button role="menuitem" onClick={() => deleteGroup(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[11px] text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"><Trash2 size={14}/> Delete group</button>
        </div>}
      </div>)}
      <div className="mt-auto pt-8">
      <div className="mb-3 flex items-center justify-between px-2"><span className="text-[10px] font-semibold uppercase tracking-[1.15px] text-(--text-4)">Manage</span></div>
      <button onClick={openManageGroups} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><Folder size={16}/> Manage groups</button>
      <div className="mb-4 mt-5 space-y-1 border-t border-(--border-subtle) pt-4"><button onClick={() => { closeSidebar(); void installApp() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><Download size={16}/> {isInstalled ? 'App installed' : 'Install app'}</button><button onClick={() => { closeSidebar(); void clearCache() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><RefreshCw size={16}/> Refresh</button></div>
      <div className="space-y-1 border-t border-(--border-subtle) pt-4"><button onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)">{theme === 'dark' ? <Moon size={16}/> : <Sun size={16}/>} Theme <span className="ml-auto rounded-md bg-(--muted) px-1.5 py-0.5 text-[11px] capitalize text-(--text-2)">{theme}</span></button></div>
      </div>
    </aside>

    <main className="lg:ml-[244px]">
      <header className="sticky top-0 z-10 flex h-[60px] items-center justify-between border-b border-(--border) bg-(--surface)/95 px-4 backdrop-blur md:h-[65px] md:px-9"><div className="flex items-center gap-2 text-[12px] text-(--text-4)"><button onClick={() => setSidebarOpen(true)} aria-label="Open menu" aria-expanded={sidebarOpen} className="-ml-1 grid size-9 place-items-center rounded-lg text-(--text-2) hover:bg-(--hover) lg:hidden"><Menu size={19}/></button><span className="hidden font-medium text-(--text-2) lg:inline">{title}</span></div><div className="flex items-center gap-1.5">{page === 'list' && <button onClick={openAddContact} aria-label="Add contact" title="Add contact" className="grid size-9 place-items-center rounded-lg bg-(--accent) text-white transition hover:bg-(--accent-hover)"><Plus size={18}/></button>}</div></header>
      {page === 'contact' ? <section className="mx-auto max-w-xl px-4 pb-10 pt-6 sm:px-5 md:px-10 md:py-9">
        <form onSubmit={addContact}>
          <div className="mb-6 flex items-center justify-between gap-2"><h1 className="text-xl font-semibold tracking-tight">{editingId ? 'Edit contact' : 'New contact'}</h1><button type="button" onClick={closeForm} aria-label="Close" title="Close" className="grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><X size={18}/></button></div>
          <div className="space-y-4"><label className="block text-xs font-medium text-(--text-2)">Full name <input required autoFocus value={name} onChange={event => setName(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label><label className="block text-xs font-medium text-(--text-2)">Mobile <input type="tel" inputMode="tel" value={phone} onChange={event => setPhone(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label><label className="block text-xs font-medium text-(--text-2)">Description <textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} placeholder="Add notes about this contact" className="mt-1.5 w-full resize-y rounded-lg border border-(--border) bg-(--surface) px-3 py-2 text-sm font-normal outline-none focus:border-(--accent-border)"/></label>{<div><p className="text-xs font-medium text-(--text-2)">Groups</p><div className="mt-1.5 flex flex-wrap gap-2"><button type="button" aria-pressed={newContactGroups.length === 0} onClick={() => setNewContactGroups([])} className={chip(newContactGroups.length === 0)}>{newContactGroups.length === 0 ? <Check size={12}/> : <Plus size={12}/>}All</button>{sortedGroups.map(group => { const on = newContactGroups.includes(group.id); return <button type="button" key={group.id} aria-pressed={on} onClick={() => setNewContactGroups(on ? newContactGroups.filter(g => g !== group.id) : [...newContactGroups, group.id])} className={chip(on)}>{on ? <Check size={12}/> : <Plus size={12}/>}{group.name}</button> })}</div></div>}</div>
          <div className="mt-8 flex justify-end gap-2">{editingId && <button type="button" onClick={deleteEditing} aria-label="Delete contact" title="Delete contact" className="mr-auto grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><Trash2 size={17}/></button>}<button type="submit" aria-label="Save" title="Save" className="grid size-10 place-items-center rounded-lg bg-(--accent) text-white hover:bg-(--accent-hover)"><Check size={18}/></button></div>
        </form>
      </section> : page === 'group' ? <section className="mx-auto max-w-xl px-4 pb-10 pt-6 sm:px-5 md:px-10 md:py-9">
        <form onSubmit={createGroup}>
          <div className="mb-6 flex items-center gap-2"><button type="button" onClick={closeForm} aria-label="Back" title="Back" className="mr-1 grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><ArrowLeft size={18}/></button><h1 className="text-xl font-semibold tracking-tight">{editingGroupId ? 'Edit group' : 'New group'}</h1></div>
          <label className="block text-xs font-medium text-(--text-2)">Group name <input required autoFocus maxLength={40} value={groupName} onChange={event => setGroupName(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label>
          <div className="mt-8 flex justify-end gap-2"><button type="button" onClick={closeForm} aria-label="Cancel" title="Cancel" className="grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><X size={18}/></button><button type="submit" aria-label="Save" title="Save" className="grid size-10 place-items-center rounded-lg bg-(--accent) text-white hover:bg-(--accent-hover)"><Check size={18}/></button></div>
        </form>
      </section> : page === 'manage-groups' ? <section className="mx-auto max-w-2xl px-4 pb-10 pt-6 sm:px-5 md:px-10 md:py-9">
        <div className="mb-6 flex items-center justify-between gap-3"><div><h1 className="text-xl font-semibold tracking-tight">Manage groups</h1><p className="mt-1 text-sm text-(--text-4)">Edit, delete, or choose a default group.</p></div><button onClick={openGroupPage} aria-label="Add group" title="Add group" className="grid size-10 place-items-center rounded-lg bg-(--accent) text-white hover:bg-(--accent-hover)"><Plus size={18}/></button></div>
        <div className="grid gap-2">{sortedGroups.map(group => <article key={group.id} className="flex items-center gap-3 rounded-xl border border-(--border) bg-(--surface) p-3"><Folder size={17} className="shrink-0 text-(--text-4)"/><span className="min-w-0 flex-1 truncate text-sm font-medium">{group.name}</span>{defaultGroupId === group.id && <span className="rounded-md bg-(--accent-soft) px-2 py-1 text-[10px] font-medium text-(--accent-text)">Default</span>}<button onClick={() => toggleDefault(group.id)} aria-label={defaultGroupId === group.id ? `Remove ${group.name} as default` : `Make ${group.name} default`} title={defaultGroupId === group.id ? 'Remove default' : 'Make default'} className={`grid size-9 place-items-center rounded-lg hover:bg-(--hover) ${defaultGroupId === group.id ? 'text-(--accent)' : 'text-(--text-4)'}`}><House size={15}/></button><button onClick={() => openEditGroup(group)} aria-label={`Edit ${group.name}`} title="Edit group" className="grid size-9 place-items-center rounded-lg text-(--text-4) hover:bg-(--hover)"><Pencil size={15}/></button><button onClick={() => deleteGroup(group.id)} aria-label={`Delete ${group.name}`} title="Delete group" className="grid size-9 place-items-center rounded-lg text-red-500 hover:bg-red-500/10"><Trash2 size={15}/></button></article>)}{groups.length === 0 && <p className="rounded-xl border border-dashed border-(--border) p-8 text-center text-sm text-(--text-4)">No groups yet.</p>}</div>
      </section> : <section className="mx-auto px-4 pb-10 pt-7 sm:px-5 sm:py-9 md:px-10 md:py-11 max-lg:pb-28">
        
        <div>
          {<div className="grid gap-3">{filtered.map((contact, index) => <article key={contact.id} data-contact-id={contact.id} style={cardStyle(index, contact.id)} className={`flex flex-col rounded-xl bg-(--surface) shadow-[0_1px_2px_#1d23300f,0_4px_14px_#1d233014] transition-shadow hover:shadow-[0_2px_4px_#1d233014,0_8px_24px_#1d23301f] even:bg-(--stripe) dark:shadow-[0_1px_2px_#0006,0_6px_18px_#0008] dark:hover:shadow-[0_2px_4px_#0008,0_10px_28px_#000a] ${drag?.id === contact.id && !drag.settling ? 'select-none' : ''}`}><div className="flex items-center gap-3 p-3.5"><div className={`grid size-10 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${avatar(contact.color)}`}>{initials(contact.name)}</div><div className="min-w-0 flex-1"><div className="flex min-w-0 items-baseline gap-2"><span className="truncate text-lg font-medium text-(--text)">{contact.name}</span><button onClick={() => setExpandedContactId(expandedContactId === contact.id ? null : contact.id)} aria-label={`${expandedContactId === contact.id ? 'Hide' : 'Show'} details for ${contact.name}`} title={expandedContactId === contact.id ? 'Hide details' : 'Show details'} aria-expanded={expandedContactId === contact.id} className="grid size-8 shrink-0 place-items-center rounded-md text-(--text-4) hover:bg-(--hover) hover:text-(--accent)">{expandedContactId === contact.id ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div>{contact.company && <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-(--text-4)"><BriefcaseBusiness size={12} className="shrink-0"/>{contact.company}</p>}</div><button type="button" aria-label={`Drag to reorder ${contact.name}`} title="Drag to reorder" onContextMenu={event => event.preventDefault()} onPointerDown={event => startDrag(event, contact.id)} onPointerMove={moveDrag} onPointerUp={() => endDrag()} onPointerCancel={() => endDrag(true)} style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }} className="grid size-8 shrink-0 cursor-grab select-none place-items-center rounded-md text-(--text-4) hover:bg-(--hover) hover:text-(--text-2) active:cursor-grabbing"><Menu size={16} className="pointer-events-none"/></button></div>{expandedContactId === contact.id && <div className="mx-3.5 mb-3 rounded-lg bg-(--hover) p-3 text-sm"><p className="text-xs font-medium text-(--text-4)">Mobile</p><p className="mt-1 text-(--text)">{contact.phone || 'No mobile number'}</p>{contact.description && <><p className="mt-3 text-xs font-medium text-(--text-4)">Description</p><p className="mt-1 whitespace-pre-wrap text-(--text-2)">{contact.description}</p></>}</div>}<div className="mt-auto flex items-center gap-2 px-3.5 pb-3.5">{(() => { const names = sortedGroups.filter(group => contact.groupIds?.includes(group.id)).map(group => group.name); const text = names.length ? names.join(', ') : 'All'; const key = `chip:${contact.id}`; return <div data-group-menu className="relative min-w-0 max-w-[45%] shrink-0"><button onClick={() => setGroupMenu(groupMenu === key ? null : key)} title={`${text} · Change group`} aria-label={`Change group for ${contact.name}, currently ${text}`} aria-haspopup="menu" aria-expanded={groupMenu === key} className="flex max-w-full items-center gap-1 rounded-full bg-(--accent-soft) px-2.5 py-1 text-[11px] font-medium text-(--accent-text) transition hover:brightness-95 hover:ring-1 hover:ring-(--accent-border) dark:hover:brightness-125"><Folder size={11} className="shrink-0"/><span className="truncate">{text}</span><ChevronDown size={11} className={`shrink-0 transition-transform ${groupMenu === key ? 'rotate-180' : ''}`}/></button>{groupMenu === key && <div role="menu" className="absolute bottom-full left-0 z-30 mb-2 w-56 overflow-hidden rounded-xl border border-(--border) bg-(--surface) p-1.5 shadow-[0_8px_30px_#0000002e] dark:shadow-[0_8px_30px_#00000080]"><p className="px-2.5 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-[.8px] text-(--text-4)">Move to</p><div className="max-h-56 overflow-y-auto">{[{ id: null as string | null, name: 'All' }, ...sortedGroups].map(target => { const current = target.id === null ? !contact.groupIds?.length : contact.groupIds?.length === 1 && contact.groupIds[0] === target.id; return <button key={target.id ?? '__all'} role="menuitemradio" aria-checked={current} onClick={() => { setGroupMenu(null); moveContact(contact.id, target.id) }} className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors ${current ? 'bg-(--accent-soft) font-medium text-(--accent-text)' : 'text-(--text-2) hover:bg-(--hover) hover:text-(--text)'}`}><Folder size={15} className="shrink-0"/><span className="truncate">{target.name}</span>{current && <Check size={14} className="ml-auto shrink-0"/>}</button> })}</div></div>}</div> })()}<div data-group-menu className="relative ml-auto shrink-0"><button onClick={() => setGroupMenu(groupMenu === `card:${contact.id}` ? null : `card:${contact.id}`)} aria-label={`Options for ${contact.name}`} title="More options" aria-haspopup="menu" aria-expanded={groupMenu === `card:${contact.id}`} className="grid size-9 place-items-center rounded-lg border border-(--border) text-(--text-4) hover:bg-(--hover) hover:text-(--text-2)"><Ellipsis size={15}/></button>{groupMenu === `card:${contact.id}` && <div role="menu" className="absolute bottom-full right-0 z-30 mb-2 w-56 overflow-hidden rounded-xl border border-(--border) bg-(--surface) p-1.5 shadow-[0_8px_30px_#0000002e] dark:shadow-[0_8px_30px_#00000080]"><button role="menuitem" onClick={() => { setGroupMenu(null); openEditContact(contact) }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors text-(--text-2) hover:bg-(--hover) hover:text-(--text)"><Pencil size={15} className="shrink-0 text-(--text-4)"/>Edit contact</button><button role="menuitem" onClick={() => { setGroupMenu(null); toggleDefaultContact(contact.id) }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors text-(--text-2) hover:bg-(--hover) hover:text-(--text)"><Star size={15} className={`shrink-0 ${defaultContactId === contact.id ? 'fill-amber-400 text-amber-400' : 'text-(--text-4)'}`}/>{defaultContactId === contact.id ? 'Remove as default' : 'Make default'}</button><div className="my-1.5 h-px bg-(--border-subtle)"/><button role="menuitem" onClick={() => { setGroupMenu(null); save(contacts.filter(c => c.id !== contact.id)); if (defaultContactId === contact.id) toggleDefaultContact(contact.id) }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors text-red-500 hover:bg-red-500/10"><Trash2 size={15} className="shrink-0"/>Delete contact</button></div>}</div>{contact.phone ? <div><QuickActions phone={contact.phone} name={contact.name} onUse={() => markContacted(contact.id)} layout="footer"/></div> : <p className="text-right text-[11px] text-(--text-4)">Add a mobile number to call or message.</p>}</div></article>)}</div>}
          {filtered.length === 0 && <div className="p-12 text-center"><div className="mx-auto grid size-10 place-items-center rounded-full bg-(--accent-soft) text-(--accent-text)"><Users size={17}/></div><p className="mt-3 text-sm font-medium">No contacts</p></div>}
        </div>
        
      </section>}
    </main>



    {notice && <div role="status" className="fixed bottom-24 left-1/2 lg:bottom-5 z-30 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-lg bg-[#252633] px-4 py-3 text-xs text-white shadow-lg lg:left-[calc(50%+122px)]">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message" className="ml-3 text-white/70 hover:text-white"><X size={13}/></button></div>}


  </div>
}

export default App
