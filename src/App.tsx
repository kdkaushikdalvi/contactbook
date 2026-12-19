import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDownAZ, BriefcaseBusiness, Check, CircleHelp, ContactRound, Ellipsis, LayoutGrid, List, Plus, Settings2, SlidersHorizontal, Sparkles, Star, Trash2, Users, X, Download, HardDriveDownload, Moon, Sun, Menu, MessageSquare, ArrowLeft, Phone, Pencil, Folder, FolderPlus, Pin, PinOff, House } from 'lucide-react'

type Contact = { id: string; name: string; phone: string; company?: string; color: string; favorite: boolean; groupIds?: string[]; contactCount?: number }
type Sort = 'most' | 'az' | 'za' | 'recent' | 'favorites'
const sortOptions: { id: Sort; label: string }[] = [
  { id: 'most', label: 'Most contacted' },
  { id: 'az', label: 'Name A–Z' },
  { id: 'za', label: 'Name Z–A' },
  { id: 'recent', label: 'Recently added' },
  { id: 'favorites', label: 'Favorites first' },
]
type Group = { id: string; name: string; pinned: boolean; createdAt: number }
/** 'all', 'favorites', or a group id */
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
const QuickActions = ({ phone, name, onUse, layout = 'row' }: { phone: string; name: string; onUse: () => void; layout?: 'row' | 'column' }) => {
  const stop = (event: { stopPropagation: () => void }) => { event.stopPropagation(); onUse() }
  const cls = layout === 'column' ? 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] hover:bg-(--hover)' : 'grid size-7 place-items-center rounded-md hover:bg-(--hover)'
  const label = (text: string) => layout === 'column' ? <span>{text}</span> : null
  return <div className={layout === 'column' ? 'flex flex-col gap-1' : 'flex items-center'}>
    <a href={`tel:${telHref(phone)}`} onClick={stop} aria-label={`Call ${name}`} title="Call" className={`${cls} text-(--text-4) hover:text-(--accent)`}><Phone size={14}/>{label('Call')}</a>
    <a href={`sms:${telHref(phone)}`} onClick={stop} aria-label={`Text ${name}`} title="Text" className={`${cls} text-(--text-4) hover:text-(--accent)`}><MessageSquare size={14}/>{label('Text')}</a>
    <a href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" onClick={stop} aria-label={`WhatsApp ${name}`} title="WhatsApp" className={`${cls} text-[#25d366]/80 hover:text-[#25d366]`}><WhatsAppIcon size={14}/>{label('WhatsApp')}</a>
  </div>
}
const initials = (name: string) => name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase()

function App() {
  const [contacts, setContacts] = useState<Contact[]>(() => readJSON<Contact[]>('people-contacts', []))
  const [groups, setGroups] = useState<Group[]>(() => readJSON<Group[]>('people-groups', []))
  const [defaultGroupId, setDefaultGroupId] = useState<string | null>(readDefaultGroup)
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
  const [filter, setFilter] = useState<Filter>(() => readDefaultGroup() ?? 'all')
  const [sort, setSort] = useState<Sort>(() => { const saved = localStorage.getItem('people-sort'); return sortOptions.some(o => o.id === saved) ? saved as Sort : 'az' })
  useEffect(() => { localStorage.setItem('people-sort', sort) }, [sort])
  const [view, setView] = useState<'list' | 'grid'>(() => localStorage.getItem('people-view') === 'grid' ? 'grid' : 'list')
  useEffect(() => { localStorage.setItem('people-view', view) }, [view])
  const [page, setPage] = useState<'list' | 'contact' | 'group'>('list')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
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
  const sortedGroups = useMemo(() => [...groups].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.name.localeCompare(b.name)), [groups])
  const activeGroup = groups.find(group => group.id === filter) ?? null
  const groupCount = (id: string) => contacts.filter(contact => contact.groupIds?.includes(id)).length
  const filtered = useMemo(() => contacts.filter(contact => filter === 'all' || (filter === 'favorites' ? contact.favorite : contact.groupIds?.includes(filter))).sort((a, b) => {
    const byName = a.name.localeCompare(b.name)
    if (sort === 'za') return -byName
    if (sort === 'most') return (b.contactCount ?? 0) - (a.contactCount ?? 0) || byName
    if (sort === 'recent') return contacts.indexOf(b) - contacts.indexOf(a)
    if (sort === 'favorites') return Number(b.favorite) - Number(a.favorite) || byName
    return byName
  }), [contacts, filter, sort])
  const markContacted = (id: string) => save(contacts.map(contact => contact.id === id ? { ...contact, contactCount: (contact.contactCount ?? 0) + 1 } : contact))
  const title = activeGroup?.name ?? (filter === 'favorites' ? 'Favorites' : 'Contacts')
  const resetForm = () => { setPage('list'); setEditingId(null); setName(''); setPhone(''); setNewContactGroups([]); setGroupName('') }
  useEffect(() => {
    const onPop = () => resetForm()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openPage = (next: 'contact' | 'group') => {
    if (page === 'list') window.history.pushState({ page: next }, '')
    else window.history.replaceState({ page: next }, '')
    setPage(next); setSidebarOpen(false); setGroupMenu(null); window.scrollTo(0, 0)
  }
  const showForm = () => openPage('contact')
  const openGroupPage = () => { setGroupName(''); openPage('group') }
  const closeForm = () => { if (window.history.state?.page) window.history.back(); else resetForm() }
  const openAddContact = () => {
    const preset = activeGroup?.id ?? defaultGroupId
    setEditingId(null); setName(''); setPhone('')
    setNewContactGroups(preset ? [preset] : [])
    showForm()
  }
  const openEditContact = (contact: Contact) => {
    setEditingId(contact.id); setName(contact.name); setPhone(contact.phone)
    setNewContactGroups(contact.groupIds ?? [])
    showForm()
  }
  const addContact = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    const fields = { name: name.trim(), phone: phone.trim(), groupIds: newContactGroups }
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
    if (groups.some(group => group.name.toLowerCase() === trimmed.toLowerCase())) { setNotice(`A group named “${trimmed}” already exists.`); return }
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
  const toggleContactGroup = (contactId: string, groupId: string) => save(contacts.map(contact => {
    if (contact.id !== contactId) return contact
    const ids = contact.groupIds ?? []
    return { ...contact, groupIds: ids.includes(groupId) ? ids.filter(g => g !== groupId) : [...ids, groupId] }
  }))
  const chip = (active: boolean) => `flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${active ? 'border-(--accent-border) bg-(--accent-soft) text-(--accent-text)' : 'border-(--border) text-(--text-3) hover:bg-(--hover)'}`
  const toggleFavorite = (id: string) => save(contacts.map(contact => contact.id === id ? { ...contact, favorite: !contact.favorite } : contact))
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
      setNotice('App cache cleared. Refreshing…')
      window.setTimeout(() => window.location.reload(), 500)
    } catch {
      setNotice('Could not clear the app cache. Please try again.')
    }
  }

  return <div className="min-h-screen bg-(--app-bg) text-(--text)">
    {sidebarOpen && <div aria-hidden="true" onClick={closeSidebar} className="fixed inset-0 z-30 bg-[#15152266] lg:hidden"/>}
    <aside aria-label="Sidebar" className={`fixed inset-y-0 left-0 z-40 flex w-[264px] max-w-[85vw] flex-col overflow-y-auto border-r border-(--border) bg-(--surface) px-4 py-6 transition-transform duration-200 lg:z-10 lg:w-[244px] lg:translate-x-0 ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
      <div className="mb-6 flex items-center justify-between"><a className="flex items-center gap-2.5 px-2" href="#"><span className="grid size-8 place-items-center rounded-[10px] bg-(--accent) text-white"><ContactRound size={18}/></span><span className="text-[15px] font-semibold tracking-[-.3px]">people<span className="text-(--accent)">.</span></span></a><button onClick={closeSidebar} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-(--text-3) hover:bg-(--hover) lg:hidden"><X size={17}/></button></div>
      <button onClick={() => { setFilter('all'); closeSidebar() }} className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] ${filter === 'all' ? 'bg-(--accent-soft) font-medium text-(--accent-text)' : 'text-(--text-3) hover:bg-(--hover)'}`}><Users size={16}/> All contacts <span className="ml-auto text-[11px] text-(--text-4)">{contacts.length}</span></button>
      <button onClick={() => { setFilter(filter === 'favorites' ? 'all' : 'favorites'); closeSidebar() }} className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] ${filter === 'favorites' ? 'bg-(--accent-soft) font-medium text-(--accent-text)' : 'text-(--text-3) hover:bg-(--hover)'}`}><Star size={16}/> Favorites <span className="ml-auto text-[11px] text-(--text-4)">{contacts.filter(contact => contact.favorite).length}</span></button>
      <div className="mb-2 mt-8 flex items-center justify-between px-2"><span className="text-[10px] font-semibold uppercase tracking-[1.15px] text-(--text-4)">Groups</span><button onClick={openGroupPage} aria-label="Create group" title="Create group" className="grid size-7 place-items-center rounded-md text-(--text-4) hover:bg-(--hover) hover:text-(--text-2)"><Plus size={15}/></button></div>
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
          <button role="menuitem" onClick={() => togglePin(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[12px] text-(--text-2) hover:bg-(--hover)">{group.pinned ? <><PinOff size={14}/> Unpin group</> : <><Pin size={14}/> Pin to top</>}</button>
          <button role="menuitem" onClick={() => toggleDefault(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[12px] text-(--text-2) hover:bg-(--hover)"><House size={14}/> {defaultGroupId === group.id ? 'Remove as default' : 'Make default'}</button>
          <button role="menuitem" onClick={() => deleteGroup(group.id)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[12px] text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"><Trash2 size={14}/> Delete group</button>
        </div>}
      </div>)}
      <div className="mb-3 mt-8 flex items-center justify-between px-2"><span className="text-[10px] font-semibold uppercase tracking-[1.15px] text-(--text-4)">Manage</span></div>
      <button className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><SlidersHorizontal size={16}/> Import & export</button>
      <div className="mb-4 mt-5 space-y-1 border-t border-(--border-subtle) pt-4"><button onClick={() => { closeSidebar(); void installApp() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><Download size={16}/> {isInstalled ? 'App installed' : 'Install app'}</button><button onClick={() => { closeSidebar(); void clearCache() }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><HardDriveDownload size={16}/> Clear app cache</button></div>
      <div className="mt-auto space-y-1 border-t border-(--border-subtle) pt-4"><button onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)">{theme === 'dark' ? <Moon size={16}/> : <Sun size={16}/>} Theme <span className="ml-auto rounded-md bg-(--muted) px-1.5 py-0.5 text-[11px] capitalize text-(--text-2)">{theme}</span></button><button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><Settings2 size={16}/> Settings</button><button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-(--text-3) hover:bg-(--hover)"><CircleHelp size={16}/> Help & feedback</button></div>
    </aside>

    <main className="lg:ml-[244px]">
      <header className="sticky top-0 z-10 flex h-[60px] items-center justify-between border-b border-(--border) bg-(--surface)/95 px-4 backdrop-blur md:h-[65px] md:px-9"><div className="flex items-center gap-2 text-[12px] text-(--text-4)"><button onClick={() => setSidebarOpen(true)} aria-label="Open menu" aria-expanded={sidebarOpen} className="-ml-1 grid size-9 place-items-center rounded-lg text-(--text-2) hover:bg-(--hover) lg:hidden"><Menu size={19}/></button><span className="grid size-8 place-items-center rounded-[10px] bg-(--accent) text-white lg:hidden"><ContactRound size={17}/></span><span className="font-semibold tracking-[-.3px] text-(--text) lg:hidden">people<span className="text-(--accent)">.</span></span><span className="hidden font-medium text-(--text-2) lg:inline">{title}</span></div><div className="flex items-center gap-1.5">{page === 'list' && <button onClick={openAddContact} aria-label="Add contact" title="Add contact" className="grid size-9 place-items-center rounded-lg bg-(--accent) text-white transition hover:bg-(--accent-hover)"><Plus size={18}/></button>}<button onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} className="grid size-9 place-items-center rounded-lg text-(--text-3) hover:bg-(--hover)">{theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}</button><button aria-label="Notifications" className="grid size-9 place-items-center rounded-lg text-(--text-3) hover:bg-(--hover)"><Sparkles size={16}/></button></div></header>
      {page === 'contact' ? <section className="mx-auto max-w-xl px-4 pb-10 pt-6 sm:px-5 md:px-10 md:py-9">
        <form onSubmit={addContact}>
          <div className="mb-6 flex items-center gap-2"><button type="button" onClick={closeForm} aria-label="Back" title="Back" className="mr-1 grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><ArrowLeft size={18}/></button><h1 className="text-xl font-semibold tracking-tight">{editingId ? 'Edit contact' : 'New contact'}</h1></div>
          <div className="space-y-4"><label className="block text-xs font-medium text-(--text-2)">Full name <input required autoFocus value={name} onChange={event => setName(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label><label className="block text-xs font-medium text-(--text-2)">Mobile <input type="tel" inputMode="tel" value={phone} onChange={event => setPhone(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label>{groups.length > 0 && <div><p className="text-xs font-medium text-(--text-2)">Groups</p><div className="mt-1.5 flex flex-wrap gap-2">{sortedGroups.map(group => { const on = newContactGroups.includes(group.id); return <button type="button" key={group.id} aria-pressed={on} onClick={() => setNewContactGroups(on ? newContactGroups.filter(g => g !== group.id) : [...newContactGroups, group.id])} className={chip(on)}>{on ? <Check size={12}/> : <Plus size={12}/>}{group.name}</button> })}</div></div>}</div>
          <div className="mt-8 flex justify-end gap-2"><button type="button" onClick={closeForm} aria-label="Cancel" title="Cancel" className="grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><X size={18}/></button><button type="submit" aria-label="Save" title="Save" className="grid size-10 place-items-center rounded-lg bg-(--accent) text-white hover:bg-(--accent-hover)"><Check size={18}/></button></div>
        </form>
      </section> : page === 'group' ? <section className="mx-auto max-w-xl px-4 pb-10 pt-6 sm:px-5 md:px-10 md:py-9">
        <form onSubmit={createGroup}>
          <div className="mb-6 flex items-center gap-2"><button type="button" onClick={closeForm} aria-label="Back" title="Back" className="mr-1 grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><ArrowLeft size={18}/></button><h1 className="text-xl font-semibold tracking-tight">New group</h1></div>
          <label className="block text-xs font-medium text-(--text-2)">Group name <input required autoFocus maxLength={40} value={groupName} onChange={event => setGroupName(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-(--border) bg-(--surface) px-3 text-sm font-normal outline-none focus:border-(--accent-border)"/></label>
          <div className="mt-8 flex justify-end gap-2"><button type="button" onClick={closeForm} aria-label="Cancel" title="Cancel" className="grid size-10 place-items-center rounded-lg border border-(--border) text-(--text-2) hover:bg-(--hover)"><X size={18}/></button><button type="submit" aria-label="Save" title="Save" className="grid size-10 place-items-center rounded-lg bg-(--accent) text-white hover:bg-(--accent-hover)"><Check size={18}/></button></div>
        </form>
      </section> : <section className="mx-auto px-4 pb-10 pt-7 sm:px-5 sm:py-9 md:px-10 md:py-11 max-lg:pb-28">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8"><div><h1 className="break-words text-[28px] font-semibold tracking-[-1.2px] sm:text-[30px] md:text-[34px]">{title}<span className="ml-2 align-middle text-[14px] font-normal tracking-normal text-(--text-4)">{filtered.length}</span></h1>{activeGroup && <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => togglePin(activeGroup.id)} aria-pressed={activeGroup.pinned} className={chip(activeGroup.pinned)}>{activeGroup.pinned ? <><Pin size={12}/> Pinned</> : <><Pin size={12}/> Pin to top</>}</button><button onClick={() => toggleDefault(activeGroup.id)} aria-pressed={defaultGroupId === activeGroup.id} className={chip(defaultGroupId === activeGroup.id)}><House size={12}/> {defaultGroupId === activeGroup.id ? 'Default group' : 'Make default'}</button></div>}</div></div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5"><div className="hidden items-center gap-1 rounded-lg border border-(--border) bg-(--surface) p-1 sm:flex"><button onClick={() => setFilter('all')} className={`rounded-md px-3 py-1.5 text-[11px] font-medium ${filter === 'all' ? 'bg-(--accent-soft) text-(--accent-text)' : 'text-(--text-3)'}`}>All contacts <span className="ml-1 text-[10px] opacity-70">{contacts.length}</span></button><button onClick={() => setFilter('favorites')} className={`rounded-md px-3 py-1.5 text-[11px] font-medium ${filter === 'favorites' ? 'bg-(--accent-soft) text-(--accent-text)' : 'text-(--text-3)'}`}>Favorites <span className="ml-1 text-[10px] opacity-70">{contacts.filter(c => c.favorite).length}</span></button></div><div className="flex w-full items-center justify-end gap-2 sm:w-auto"><div data-group-menu className="relative"><button onClick={() => setGroupMenu(groupMenu === '__sort' ? null : '__sort')} aria-label="Sort" title={sortOptions.find(o => o.id === sort)?.label} aria-haspopup="menu" aria-expanded={groupMenu === '__sort'} className="grid size-10 shrink-0 place-items-center rounded-lg border border-(--border) bg-(--surface) text-(--text-3) hover:bg-(--hover) sm:size-[34px]"><ArrowDownAZ size={15}/></button>{groupMenu === '__sort' && <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-44 rounded-lg border border-(--border) bg-(--surface) p-1 shadow-xl">{sortOptions.map(option => <button key={option.id} role="menuitemradio" aria-checked={sort === option.id} onClick={() => { setSort(option.id); setGroupMenu(null) }} className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[12px] hover:bg-(--hover) ${sort === option.id ? 'font-medium text-(--accent-text)' : 'text-(--text-2)'}`}>{option.label}{sort === option.id && <Check size={13}/>}</button>)}</div>}</div><div className="flex shrink-0 rounded-lg border border-(--border) bg-(--surface) p-0.5"><button aria-label="List view" onClick={() => setView('list')} className={`grid size-8 place-items-center rounded-md sm:size-7 ${view === 'list' ? 'bg-(--muted) text-(--text-2)' : 'text-(--text-4)'}`}><List size={15}/></button><button aria-label="Grid view" onClick={() => setView('grid')} className={`grid size-8 place-items-center rounded-md sm:size-7 ${view === 'grid' ? 'bg-(--muted) text-(--text-2)' : 'text-(--text-4)'}`}><LayoutGrid size={14}/></button></div></div></div>
        <div className="overflow-hidden rounded-xl border border-(--border) bg-(--surface) shadow-[0_2px_8px_#1d23300a]">
          {view === 'list' ? <><div className="hidden grid-cols-[minmax(175px,1.35fr)_minmax(180px,1.2fr)_minmax(120px,.9fr)_120px] items-center gap-3 border-b border-(--border-subtle) bg-(--surface-subtle) px-5 py-3 text-[9px] font-semibold uppercase tracking-[.85px] text-(--text-4) sm:grid"><span>Name</span><span>Mobile</span><span>Company</span><span/></div>{filtered.map(contact => <div key={contact.id} onClick={() => setSelected(selected === contact.id ? null : contact.id)} className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-(--border-subtle) px-3 py-3.5 transition last:border-0 hover:bg-(--hover) sm:grid-cols-[minmax(175px,1.35fr)_minmax(180px,1.2fr)_minmax(120px,.9fr)_120px] sm:gap-3 sm:px-5"><div className="flex min-w-0 items-center gap-3"><div className={`grid size-10 shrink-0 place-items-center rounded-full text-[10px] font-semibold sm:size-[34px] ${avatar(contact.color)}`}>{initials(contact.name)}</div><div className="min-w-0"><div className="truncate text-[13px] font-medium text-(--text) sm:text-[12px]">{contact.name}</div>{contact.phone && <a href={`tel:${telHref(contact.phone)}`} onClick={event => event.stopPropagation()} className="mt-0.5 block truncate text-[11px] text-(--text-3) hover:text-(--accent) sm:hidden">{contact.phone}</a>}</div></div>{contact.phone ? <a href={`tel:${telHref(contact.phone)}`} onClick={event => event.stopPropagation()} className="hidden truncate text-[11px] text-(--text-3) hover:text-(--accent) sm:block">{contact.phone}</a> : <span className="hidden text-[11px] text-(--text-4) sm:block">—</span>}<div className="hidden items-center gap-1.5 truncate text-[11px] text-(--text-3) sm:flex"><BriefcaseBusiness size={13} className="shrink-0 text-(--text-4)"/>{contact.company || '—'}</div><div className="flex items-center justify-end">{contact.phone && <QuickActions phone={contact.phone} name={contact.name} onUse={() => markContacted(contact.id)}/>}<button aria-label={`Toggle ${contact.name} favorite`} onClick={event => { event.stopPropagation(); toggleFavorite(contact.id) }} className="grid size-8 place-items-center rounded-md text-(--text-5) hover:bg-(--hover) hover:text-[#e8aa45]">{contact.favorite ? <Star size={15} fill="#f3bd59" className="text-[#f3bd59]"/> : <Star size={15}/>}</button></div></div>)}</> : <div className="grid gap-3 p-3 sm:p-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(contact => <article key={contact.id} className="flex flex-col rounded-lg border border-(--border-subtle) p-4"><div className="flex items-start justify-between"><div className={`grid size-10 place-items-center rounded-full text-xs font-semibold ${avatar(contact.color)}`}>{initials(contact.name)}</div><div className="flex items-center gap-1"><button onClick={() => openEditContact(contact)} aria-label={`Edit ${contact.name}`} title="Edit contact" className="grid size-8 place-items-center rounded-md text-(--text-4) hover:bg-(--hover) hover:text-(--text-2)"><Pencil size={14}/></button></div></div><h3 className="mt-3 text-sm font-medium">{contact.name}</h3>{contact.phone ? <a className="mt-1 block truncate text-xs text-(--text-3) hover:text-(--accent)" href={`tel:${telHref(contact.phone)}`}>{contact.phone}</a> : <p className="mt-1 text-xs text-(--text-4)">No mobile</p>}{contact.company && <p className="mt-3 text-xs text-(--text-4)">{contact.company}</p>}<><div className="min-h-4 flex-1"/><div className="-mx-4 -mb-4 border-t border-(--border-subtle) px-3 py-2">{contact.phone ? <QuickActions phone={contact.phone} name={contact.name} onUse={() => markContacted(contact.id)} layout="column"/> : <p className="px-3 py-2 text-xs text-(--text-4)">Add a phone number to enable actions.</p>}<button onClick={() => toggleFavorite(contact.id)} aria-label={contact.favorite ? `Remove ${contact.name} from favorites` : `Add ${contact.name} to favorites`} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] text-(--text-3) hover:bg-(--hover) hover:text-[#e8aa45]"><Star size={14} fill={contact.favorite ? '#f3bd59' : 'none'} className={contact.favorite ? 'text-[#f3bd59]' : ''}/>{contact.favorite ? 'Remove favorite' : 'Add to favorites'}</button></div></></article>)}</div>}
          {filtered.length === 0 && <div className="p-12 text-center"><div className="mx-auto grid size-10 place-items-center rounded-full bg-(--accent-soft) text-(--accent-text)"><Users size={17}/></div><p className="mt-3 text-sm font-medium">{filter === 'favorites' ? 'No favorites' : 'No contacts'}</p></div>}
        </div>
        {selected && (() => { const contact = contacts.find(c => c.id === selected); if (!contact) return null; return <div className="mt-4 rounded-xl border border-(--border) bg-(--surface) p-4"><div className="flex items-center gap-4"><div className={`grid size-11 place-items-center rounded-full text-xs font-semibold ${avatar(contact.color)}`}>{initials(contact.name)}</div><div className="min-w-0 flex-1"><p className="text-sm font-medium">{contact.name}</p><p className="mt-1 text-xs text-(--text-3)">{[contact.phone, contact.company].filter(Boolean).join(' · ') || 'No mobile'}</p></div>{contact.phone && <QuickActions phone={contact.phone} name={contact.name} onUse={() => markContacted(contact.id)}/>}<button onClick={() => openEditContact(contact)} aria-label={`Edit ${contact.name}`} title="Edit contact" className="flex items-center gap-1.5 rounded-lg border border-(--border) px-3 py-2 text-xs text-(--text-2) hover:bg-(--hover)"><Pencil size={13}/> Edit</button><button onClick={() => { save(contacts.filter(c => c.id !== selected)); setSelected(null) }} aria-label="Delete contact" className="grid size-8 place-items-center rounded-lg text-(--text-4) hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-500"><Trash2 size={14}/></button></div><div className="mt-4 border-t border-(--border-subtle) pt-3"><p className="mb-2 text-[10px] font-semibold uppercase tracking-[1px] text-(--text-4)">Groups</p>{groups.length ? <div className="flex flex-wrap gap-2">{sortedGroups.map(group => { const inGroup = contact.groupIds?.includes(group.id) ?? false; return <button key={group.id} onClick={() => toggleContactGroup(contact.id, group.id)} aria-pressed={inGroup} className={chip(inGroup)}>{inGroup ? <Check size={12}/> : <Plus size={12}/>}{group.name}</button> })}</div> : <button onClick={openGroupPage} className={chip(false)}><FolderPlus size={12}/> Create a group</button>}</div></div> })()}
      </section>}
    </main>



    {notice && <div role="status" className="fixed bottom-24 left-1/2 lg:bottom-5 z-30 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-lg bg-[#252633] px-4 py-3 text-xs text-white shadow-lg lg:left-[calc(50%+122px)]">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message" className="ml-3 text-white/70 hover:text-white"><X size={13}/></button></div>}


  </div>
}

export default App
