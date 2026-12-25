import { lazy, Suspense, useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { PanelSkeleton } from './PanelSkeleton'
import { leaveRef } from './leave'
import Dashboard from './Dashboard'
import CockpitPanel from './CockpitPanel'
import PlanningPanel, { type TabKey as PlanningTabKey } from './PlanningPanel'
import RoadmapPanel from './RoadmapPanel'
import TimelinePanel from './TimelinePanel'
import CalendarPanel from './CalendarPanel'
// Lazy: DocsPanel pulls the whole Tiptap tree — including the drag handle's
// required @tiptap/extension-collaboration + y-tiptap peers, which drag in yjs
// (~34 kB gzip of machinery this app never uses; realtime collaboration is
// explicitly out of scope). Statically imported it sat in the entry chunk, so
// every user paid ~240 kB raw on first paint whether or not they opened a doc.
const DocsPanel = lazy(() => import('./DocsPanel'))
import CanvasPanel from './CanvasPanel'
import ContextPackBuilder from './ContextPackBuilder'
import ContextFilesPanel from './ContextFilesPanel'
import MarkdownPreviewPanel from './MarkdownPreviewPanel'
import ApprovalQueuePanel from './ApprovalQueuePanel'
import AgentRunsPanel from './AgentRunsPanel'
import RemindersPanel from './RemindersPanel'
import SettingsPanel from './SettingsPanel'
import TeamPanel from './TeamPanel'
import AboutModal from './AboutModal'
import AgentPromptsModal from './AgentPromptsModal'
import NotificationsBell from './NotificationsBell'
import { SidebarTodos } from './SidebarTodos'
import { useAuthInfo } from './auth'
import { Icon } from './Icon'
import { api, type McpActivity, type NotificationItem, type Project, type Workspace } from '../api/client'
import { OPEN_APPROVALS_FRAGMENT, captureTitle, parseCapture, type Capture, type CaptureType } from './capture'
import './layout.css'


/** Where each clip type lands, and which Planning tab it opens (D66: the type
 *  is chosen in the context menu, so the app never has to ask). */
const CAPTURE_ROUTE: Record<CaptureType, { view: MainView; planningTab?: PlanningTabKey }> = {
  task: { view: 'planning', planningTab: 'tasks' },
  phase: { view: 'planning', planningTab: 'phases' },
  decision: { view: 'planning', planningTab: 'decisions' },
  risk: { view: 'planning', planningTab: 'risks' },
  todo: { view: 'dashboard' },  // the todo list is in the sidebar, on every view
  doc: { view: 'docs' },
}

export type MainView =
  | 'dashboard' | 'cockpit' | 'planning' | 'roadmap' | 'timeline' | 'calendar' | 'docs'
  | 'notes' | 'canvas' | 'context-pack' | 'context-files' | 'preview' | 'approvals'
  | 'agent-runs' | 'reminders' | 'team' | 'settings'

export interface SelectedProject {
  id: string
  title: string
  slug: string
  // #183 step 2: needed to rebuild a /w/:workspaceSlug/p/:projectSlug URL when
  // routed. Unused (and never populated from a stale pre-migration NAV_KEY
  // value) outside routed mode — uncontrolled Layout never constructs a URL.
  workspaceSlug: string
  mode?: Project['mode']
}

/** The 14 views that live under a project's route (D63's URL shape). The
 *  other three — dashboard, settings, team — are their own top-level routes,
 *  not project-scoped (team's own panel takes no projectId). */
export const PROJECT_SCOPED_VIEWS = [
  'cockpit', 'planning', 'roadmap', 'timeline', 'calendar', 'docs', 'notes',
  'canvas', 'context-pack', 'context-files', 'preview', 'approvals',
  'agent-runs', 'reminders',
] as const satisfies readonly MainView[]

export function isProjectScopedView(v: string): v is (typeof PROJECT_SCOPED_VIEWS)[number] {
  return (PROJECT_SCOPED_VIEWS as readonly string[]).includes(v)
}

/**
 * Where a notification row should land (#95).
 *
 * Every non-approval row used to go to the Tasks tab generally — including rows
 * about a blocker or a milestone, which live on other tabs — and none carried
 * the item it was about. The feed id is `kind:entity_id`, so the entity to
 * scroll to is already in hand. Pure, so the mapping is testable without
 * rendering the whole shell.
 */
export function notificationTarget(item: NotificationItem): {
  view: MainView
  planningTab?: PlanningTabKey
  focusEntityId?: string
} {
  const focusEntityId = item.id.slice(item.id.indexOf(':') + 1) || undefined
  if (item.kind.startsWith('approval_')) return { view: 'approvals' }
  if (item.kind === 'blocker_open')
    return { view: 'planning', planningTab: 'risks', focusEntityId }
  if (item.kind === 'milestone_missed')
    return { view: 'planning', planningTab: 'milestones', focusEntityId }
  return { view: 'planning', planningTab: 'tasks', focusEntityId }
}

const NAV: { group: string; items: { view: MainView; label: string; icon: string }[] }[] = [
  { group: 'Workspace', items: [
    { view: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { view: 'cockpit', label: 'Cockpit', icon: 'zap' },
    { view: 'canvas', label: 'Canvas', icon: 'palette' },
    { view: 'planning', label: 'Planning', icon: 'layers' },
    { view: 'roadmap', label: 'Roadmap', icon: 'columns' },
    { view: 'timeline', label: 'Timeline', icon: 'clock' },
    { view: 'calendar', label: 'Calendar', icon: 'calendar' },
    { view: 'notes', label: 'Notes', icon: 'edit' },
  ] },
  { group: 'Context', items: [
    { view: 'docs', label: 'Docs', icon: 'file' },
    { view: 'context-pack', label: 'Context Pack', icon: 'inbox' },
    { view: 'context-files', label: 'Context Files', icon: 'folder' },
    { view: 'preview', label: 'Markdown Preview', icon: 'code' },
  ] },
  { group: 'Approvals & Activity', items: [
    { view: 'approvals', label: 'Approvals', icon: 'check' },
    { view: 'agent-runs', label: 'Agent Runs', icon: 'table' },
    { view: 'reminders', label: 'Reminders', icon: 'bell' },
  ] },
  { group: 'System', items: [
    // 'team' is team-mode only — filtered out of nav + quick-nav in local mode.
    { view: 'team', label: 'Team', icon: 'users' },
    { view: 'settings', label: 'Settings', icon: 'settings' },
  ] },
]

// System lives in the account menu, not the sidebar nav — still reachable via Ctrl+K.
const ACCOUNT_MENU = NAV.find(g => g.group === 'System')!.items

const AGENTIC_VIEWS = new Set<MainView>(['context-pack', 'context-files', 'preview', 'approvals', 'agent-runs'])

function navGroups(teamMode: boolean, agentic: boolean) {
  return NAV.map(g => ({
    ...g,
    items: g.items.filter(it => (teamMode || it.view !== 'team') && (agentic || !AGENTIC_VIEWS.has(it.view))),
  })).filter(g => g.items.length > 0)
}

function isMobileViewport(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 639px)').matches
}

const TITLES: Record<MainView, { title: string; sub: string }> = {
  dashboard: { title: 'Dashboard', sub: 'Workspace overview' },
  cockpit: { title: 'Cockpit', sub: 'Project command center' },
  planning: { title: 'Planning', sub: 'Phases, tasks, milestones & risks' },
  roadmap: { title: 'Roadmap', sub: 'Progress across phases & stages' },
  timeline: { title: 'Timeline', sub: 'Audited project activity' },
  calendar: { title: 'Calendar', sub: 'Events, milestones & due dates' },
  docs: { title: 'Docs', sub: 'Project documents' },
  notes: { title: 'Notes', sub: 'Quick rich-text notes' },
  canvas: { title: 'Canvas', sub: 'Project whiteboard' },
  'context-pack': { title: 'Context Pack', sub: 'Build an AI context pack' },
  'context-files': { title: 'Context Files', sub: 'Generated Markdown context' },
  preview: { title: 'Markdown Preview', sub: 'Rendered context files & docs' },
  approvals: { title: 'Approval Queue', sub: 'Pending agent proposals' },
  'agent-runs': { title: 'Agent Runs', sub: 'Execution telemetry & analytics' },
  reminders: { title: 'Reminders', sub: 'Email reminders & send history' },
  team: { title: 'Team', sub: 'People, roles & access' },
  settings: { title: 'Settings', sub: 'Connections & runtime switches' },
}

/** Close a popover on outside-click or Escape. Shared by the project + account menus. */
function useDismiss(
  open: boolean,
  ref: RefObject<HTMLElement | null>,
  setOpen: Dispatch<SetStateAction<boolean>>,
) {
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, ref, setOpen])
}

// Survive a refresh: the open view + selected project are the whole of navigation state.
const NAV_KEY = 'planarus.nav'
function loadNav(): { view?: MainView; project?: SelectedProject } {
  try {
    const saved = JSON.parse(localStorage.getItem(NAV_KEY) ?? '{}')
    // A view removed since the state was written would crash TITLES[] — fall back.
    return saved?.view in TITLES ? saved : { ...saved, view: undefined }
  } catch {
    return {}
  }
}

/** Two-letter brand fallback, matching the "P" of the sidebar brand mark. */
const MARK = 'PL'

function initials(s: string): string {
  return (
    s.replace(/[^a-zA-Z0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2)
      .map((w) => w[0]).join('').toUpperCase() || MARK
  )
}

// Is the API answering? The page itself proves nothing: Vite keeps serving a
// perfectly good shell after uvicorn has died, so "the tab is open" and "the app
// works" are different claims. /info is the cheapest route that touches the API
// and needs no session, which matters because this has to keep reporting after
// one expires. A minute is deliberately slow - this reports a service being
// down, not latency.
function useApiHealth(): boolean | null {
  const [healthy, setHealthy] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    const ping = () =>
      api.info.get().then(
        () => { if (live) setHealthy(true) },
        () => { if (live) setHealthy(false) },
      )
    void ping()
    const timer = setInterval(() => void ping(), 60_000)
    return () => { live = false; clearInterval(timer) }
  }, [])
  return healthy
}

function HealthDot({ healthy }: { healthy: boolean | null }) {
  const state = healthy === null ? 'unknown' : healthy ? 'ok' : 'down'
  const label =
    healthy === null ? 'Checking the API' : healthy ? 'API healthy' : 'The API is not answering'
  return <span className={`ab-health ab-health--${state}`} role="img" aria-label={label} title={label} />
}

function useMcpActivity(): McpActivity[] {
  const [activity, setActivity] = useState<McpActivity[]>([])
  useEffect(() => {
    // Older embedded clients and lightweight test doubles can predate the
    // optional activity endpoint. The indicator is informational, so absence
    // must degrade to idle rather than stop the whole shell from rendering.
    const listActivity = api.mcpActivity?.list
    if (!listActivity) return
    let live = true
    const refresh = () => listActivity().then(
      rows => { if (live) setActivity(rows) },
      () => { if (live) setActivity([]) },
    )
    void refresh()
    const timer = setInterval(() => void refresh(), 10_000)
    return () => { live = false; clearInterval(timer) }
  }, [])
  return activity
}

function McpActivityIndicator({ activity }: { activity: McpActivity[] }) {
  const current = activity[0]
  const agent = current?.actor_ref.replace(/^mcp:/, '') || 'agent'
  const active = Boolean(current)
  const title = active
    ? `${agent} used ${current.tool_name} through MCP for ${current.project_title} in the last minute`
    : 'No project-scoped AI or MCP activity in the last minute'
  return (
    <span className={`ab-mcp-activity ab-mcp-activity--${active ? 'active' : 'idle'}`} title={title} aria-label={title}>
      <span className="ab-mcp-activity-dot" aria-hidden="true" />
      <span>{active ? `AI / MCP · ${current.project_title}` : 'AI / MCP · idle'}</span>
    </span>
  )
}

// This line said "local" whether or not it was, so the one place a signed-in
// teammate could confirm which server they were on was the account menu. Mode
// comes from the session (an account exists only when the gate is on) and the
// health dot rides along, because "team mode" and "still answering" are the two
// things a window opened from the tray cannot work out for itself.
function BrandEnv({ team, healthy }: { team: boolean; healthy: boolean | null }) {
  return (
    <div className="ab-brand-env">
      <HealthDot healthy={healthy} />
      {team ? 'team' : 'local'} · :{window.location.port || '80'}
      <LanAddress />
    </div>
  )
}

// The address a teammate types to reach this machine. The port comes from the
// browser; the IP has to come from the API, since a page served over loopback
// cannot see which adapter is on the LAN. Hidden when the box has no LAN route.
function LanAddress() {
  const [ip, setIp] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    api.info.get().then((i) => setIp(i.lan_ip)).catch(() => {})
  }, [])
  if (!ip) return null
  const url = `http://${ip}:${window.location.port || '80'}`
  return (
    <>
      {' · '}
      <button
        type="button"
        className="ab-brand-ip"
        title={`Copy ${url} — other devices can reach it only in LAN team mode`}
        onClick={() => void navigator.clipboard?.writeText(url).then(() => setCopied(true), () => {})}
      >
        {copied ? 'copied ✓' : 'ip'}
      </button>
    </>
  )
}

export interface LayoutProps {
  /** Seeds mainView for an UNCONTROLLED mount — the bare `/` dashboard and the
   *  standalone /settings and /team routes. NAV_KEY is still read as the
   *  fallback exactly as before (D64: only a bare `/` visit consults it). */
  initialView?: MainView
  /**
   * #183 step 2: full URL control for the 14 project-scoped views. When
   * present, `mainView`/`project` mirror `routed.view`/`routed.project`
   * instead of local state, and every internal navigation call — the single
   * `navigate()` choke point below, plus `setMainView`/`setProject` directly
   * — calls `routed.onNavigate` instead of touching state, so the URL is the
   * one source of truth (D64) and NAV_KEY is never read for it.
   *
   * Omitted entirely (tests; the three standalone routes above): Layout is
   * the original, fully self-contained, NAV_KEY-backed component.
   */
  routed?: {
    project: SelectedProject
    view: MainView
    // planningTab: only meaningful (and only ever passed) when view === 'planning' —
    // carried here so a navigation INTO Planning and its tab land in one URL
    // push, rather than two (see onPlanningTabChange below for a same-view
    // tab switch, which is the other half of this).
    onNavigate: (view: MainView, project: SelectedProject, planningTab?: PlanningTabKey) => void
    /**
     * #183 step 3: the nested detail routes (approvals -> tasks -> docs, in
     * that order of value). At most one view has a detail id at a time, so a
     * single generic slot covers all three rather than one typed prop per
     * view — Layout just forwards it to whichever panel is currently active.
     */
    detailId?: string
    // string | null rather than just string: a task's TaskDialog can be
    // explicitly closed (unlike the approvals master-detail, which has no
    // close affordance today), and null means "back to the bare view".
    onSelectDetail?: (id: string | null) => void
    /**
     * #183 step 4: the sweep's one fix — Planning's own sub-tabs, reflected
     * in the URL as `?tab=`. Read from the query string by ProjectRoute
     * (defaults to 'phases' when absent/unrecognised), and written back
     * whenever PlanningPanel reports a tab change.
     */
    planningTab?: PlanningTabKey
    onPlanningTabChange?: (tab: PlanningTabKey) => void
  }
}

export default function Layout({ initialView, routed }: LayoutProps = {}) {
  const { me, signOut } = useAuthInfo()
  // One poller for the whole shell: the sidebar and the account menu are making
  // the same claim, and two intervals would let them disagree.
  const apiHealthy = useApiHealth()
  const mcpActivity = useMcpActivity()
  const [internalMainView, setInternalMainView] = useState<MainView>(
    () => routed?.view ?? initialView ?? loadNav().view ?? 'dashboard',
  )
  const [internalProject, setInternalProject] = useState<SelectedProject | null>(
    () => routed?.project ?? loadNav().project ?? null,
  )
  const mainView = routed?.view ?? internalMainView
  const project = routed?.project ?? internalProject
  // Every "set the view" call site below still calls this — routed mode
  // redirects it into a URL change instead of a state write.
  const setMainView = (v: MainView) => {
    if (routed) routed.onNavigate(v, project!)
    else setInternalMainView(v)
  }
  // A route-resolved project is always non-null; `p` is only ever null from
  // the uncontrolled "clear selection" path (line ~453 below), which routed
  // mode never takes (its dashboard/settings/team destinations don't clear
  // the project, they just navigate away from it).
  const setProject = (p: SelectedProject | null) => {
    if (routed) { if (p) routed.onNavigate(mainView, p) }
    else setInternalProject(p)
  }
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null)
  useEffect(() => {
    api.workspaces.list().then(setWorkspaces).catch(() => setWorkspaces([]))
  }, [])
  // Resolves a *different* project's workspace slug when routed mode needs to
  // rebuild the URL for it (switching projects, or a cross-project
  // notification) — the picker/notification API responses carry workspace_id,
  // not workspace_id's slug.
  const workspaceSlugFor = (workspaceId: string): string | undefined =>
    workspaces?.find(w => w.id === workspaceId)?.slug
  const [theme, setTheme] = useState<string>(
    () => document.documentElement.getAttribute('data-theme') || 'light-cosmo',
  )
  const [aboutOpen, setAboutOpen] = useState(false)
  const [agentPromptsOpen, setAgentPromptsOpen] = useState(false)
  const [agentPromptsFor, setAgentPromptsFor] = useState<Project | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileNavMode, setMobileNavMode] = useState(isMobileViewport)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [planningTab, setPlanningTab] = useState<PlanningTabKey>('phases')
  // #95: which row Planning should scroll to and mark, when we got there from a
  // notification about one specific item.
  const [planningFocus, setPlanningFocus] = useState<string | undefined>(undefined)
  // #106: a clip handed over by the extension, waiting for its panel to consume
  // it. Held here because Layout is what reads the fragment and what decides
  // which panel opens.
  const [capture, setCapture] = useState<Capture | null>(null)
  const [projMenuOpen, setProjMenuOpen] = useState(false)
  const [acctMenuOpen, setAcctMenuOpen] = useState(false)
  const [projects, setProjects] = useState<Project[] | null>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const projMenuRef = useRef<HTMLDivElement>(null)
  const acctMenuRef = useRef<HTMLDivElement>(null)

  const isDark = theme.startsWith('dark')
  const toggleTheme = () => {
    const next = isDark ? 'light-cosmo' : 'dark-cosmo'
    document.documentElement.setAttribute('data-theme', next)
    // Persist, or the choice silently reverts on the next load. The inline
    // script in index.html reads this key before first paint.
    try {
      localStorage.setItem('planarus.theme', next)
    } catch {
      /* private mode — the toggle still works for this session */
    }
    setTheme(next)
  }

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mobileMenuOpen])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(max-width: 639px)')
    const update = () => setMobileNavMode(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    if (sidebarRef.current) sidebarRef.current.inert = mobileNavMode && !mobileMenuOpen
    if (mobileNavMode && mobileMenuOpen) {
      sidebarRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    }
  }, [mobileMenuOpen, mobileNavMode])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!projMenuOpen) return
    // Refetch each open so newly created/renamed projects show; keep the cached list visible meanwhile.
    api.projects.list().then(setProjects).catch(() => setProjects(prev => prev ?? []))
  }, [projMenuOpen])

  useDismiss(projMenuOpen, projMenuRef, setProjMenuOpen)
  useDismiss(acctMenuOpen, acctMenuRef, setAcctMenuOpen)

  useEffect(() => {
    localStorage.setItem(NAV_KEY, JSON.stringify({ view: mainView, project }))
  }, [mainView, project])

  useEffect(() => {
    // A restored project that has since been deleted would leave every reload broken.
    // Routed mode skips this: ProjectRoute already re-resolved the slug into a
    // live project moments before Layout mounted, so this would be a redundant
    // fetch (and setProject(null) is a no-op there anyway — see setProject above).
    if (!routed && project) api.projects.get(project.id).catch(() => setProject(null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // #106/#108: the extension's whole API is this fragment. Read once on mount,
  // then strip it — otherwise a refresh re-fires the same clip (or reopens the
  // queue) twice. Anything malformed parses to null and the app boots normally
  // (D65: the extension holds no credential, so this fragment is untrusted).
  useEffect(() => {
    const hash = window.location.hash
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    // #108: the badge's click-through. No payload to validate — a bare marker,
    // so there is nothing here an attacker-controlled fragment could smuggle.
    if (hash === OPEN_APPROVALS_FRAGMENT) {
      setMainView('approvals')
      return
    }
    const clip = parseCapture(hash)
    if (!clip) return
    const route = CAPTURE_ROUTE[clip.type]
    setCapture(clip)
    if (route.planningTab) setPlanningTab(route.planningTab)
    setMainView(route.view)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const closeMenu = () => setMobileMenuOpen(false)

  // The one place a view (optionally with a different project) is applied —
  // routed or not. `projectOverride` covers the two calls that jump to a
  // project other than the current one (openNotification below).
  const navigate = (
    view: MainView,
    options?: { planningTab?: PlanningTabKey; focusEntityId?: string },
    projectOverride?: SelectedProject,
  ) => {
    const targetProject = projectOverride ?? project
    if (targetProject?.mode === 'normal' && AGENTIC_VIEWS.has(view)) view = 'cockpit'
    if (view === 'planning') {
      setPlanningTab(options?.planningTab ?? 'phases')
      setPlanningFocus(options?.focusEntityId)
    }
    if (routed) {
      routed.onNavigate(view, projectOverride ?? project!, view === 'planning' ? (options?.planningTab ?? 'phases') : undefined)
    } else {
      if (projectOverride) setInternalProject(projectOverride)
      setInternalMainView(view)
    }
    setSearchQuery('')
    setSearchOpen(false)
    if (mobileNavMode) menuBtnRef.current?.focus()
    closeMenu()
  }

  // `open` = came from a Dashboard card, where the click means "take me into it".
  // Switching via the sidebar selector keeps you on whatever view you were reading.
  const selectProject = (p: SelectedProject, opts?: { open?: boolean }) => {
    const requestedView = opts?.open ? 'cockpit' : mainView
    const nextView = p.mode === 'normal' && AGENTIC_VIEWS.has(requestedView) ? 'cockpit' : requestedView
    if (routed) {
      routed.onNavigate(nextView, p)
    } else {
      setInternalProject(p)
      if (opts?.open) setInternalMainView('cockpit')
    }
    if (mobileNavMode) menuBtnRef.current?.focus()
    closeMenu()
  }

  useEffect(() => {
    if (project?.mode === 'normal' && AGENTIC_VIEWS.has(mainView)) navigate('cockpit')
    // navigate is intentionally excluded: it is recreated each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, project?.mode, mainView])

  const openNotification = async (item: NotificationItem) => {
    let target = project ?? undefined
    if (project?.id !== item.project_id) {
      const t = await api.projects.get(item.project_id)
      target = { id: t.id, title: t.title, slug: t.slug, workspaceSlug: workspaceSlugFor(t.workspace_id) ?? '', mode: t.mode }
    }
    const { view, ...options } = notificationTarget(item)
    navigate(view, options, target)
  }

  const placeholder = (
    <div className="card" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
      <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
        Select a project on the Dashboard first.
      </p>
      <button className="btn btn-solid btn-sm" type="button" onClick={() => setMainView('dashboard')}>
        Go to Dashboard
      </button>
    </div>
  )

  const { title, sub } = TITLES[mainView]
  const agentic = project?.mode !== 'normal'
  const groups = useMemo(() => navGroups(Boolean(me), agentic), [me, agentic])
  const searchableItems = useMemo(
    () => groups.flatMap(g => g.items.map(item => ({ ...item, group: g.group }))),
    [groups],
  )
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return []
    return searchableItems.filter(item =>
      `${item.label} ${item.group} ${TITLES[item.view].sub}`.toLowerCase().includes(query),
    ).slice(0, 6)
  }, [searchQuery, searchableItems])

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setSearchQuery('')
      setSearchOpen(false)
      event.currentTarget.blur()
    } else if (event.key === 'Enter' && searchResults[0]) {
      event.preventDefault()
      navigate(searchResults[0].view)
    }
  }

  return (
    <div className="ab-app">
      {mobileMenuOpen && (
        <div className="ab-menu-overlay" ref={leaveRef} aria-hidden="true" onClick={() => {
          closeMenu()
          menuBtnRef.current?.focus()
        }} />
      )}
      <aside
        ref={sidebarRef}
        id="ab-sidebar"
        className={`ab-sidebar${mobileMenuOpen ? ' ab-sidebar--open' : ''}`}
        aria-hidden={mobileNavMode && !mobileMenuOpen ? true : undefined}
      >
        <div className="ab-brand">
          <img className="ab-brand-mark" src="/planarus-icon.png" alt="" aria-hidden="true" />
          <div>
            <div className="ab-brand-titleline">
              <div className="ab-brand-name">Planarus</div>
            </div>
            <BrandEnv team={!!me} healthy={apiHealthy} />
            {agentic && <McpActivityIndicator activity={mcpActivity} />}
          </div>
        </div>

        {/* Pinned above the scroll container: the selector stays put as the nav
            scrolls, and its menu is no longer clipped by that container's overflow. */}
        <div className="ab-side-pin">
          <div className="ab-projsel-wrap" ref={projMenuRef}>
            <button
              className="ab-projsel"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={projMenuOpen}
              aria-label="Switch project"
              onClick={() => setProjMenuOpen(v => !v)}
            >
              <span className="pj-mark">{project ? initials(project.title) : MARK}</span>
              <span className="pj-meta">
                <span className="pj-name">{project ? project.title : 'All projects'}</span>
                <span className="pj-sub">{project ? project.slug : 'Select a project'}</span>
              </span>
              <Icon name="chevron-down" className="ic-14" />
            </button>
            {projMenuOpen && (
              <div className="ab-projsel-menu" ref={leaveRef} role="listbox">
                <button
                  type="button"
                  className="ab-projsel-item"
                  role="option"
                  aria-selected={!project}
                  onClick={() => { setProject(null); setProjMenuOpen(false); navigate('dashboard') }}
                >
                  All projects
                </button>
                {projects === null ? (
                  <div className="ab-projsel-empty">Loading…</div>
                ) : projects.length === 0 ? (
                  <div className="ab-projsel-empty">No projects yet</div>
                ) : projects.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    className="ab-projsel-item"
                    role="option"
                    aria-selected={project?.id === p.id}
                    onClick={() => {
                      selectProject({ id: p.id, title: p.title, slug: p.slug, workspaceSlug: workspaceSlugFor(p.workspace_id) ?? '', mode: p.mode })
                      setProjMenuOpen(false)
                    }}
                  >
                    <span className="pj-name">{p.title}</span>
                    <span className="pj-sub">{p.slug}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="ab-side-scroll">
          {groups.filter(g => g.group !== 'System').map((grp) => (
            <nav className="sidebar-nav" aria-label={grp.group} key={grp.group}>
              <div className="sidebar-nav-label">{grp.group}</div>
              {grp.items.map((it) => {
                const active = mainView === it.view
                return (
                  <button
                    key={it.view}
                    type="button"
                    className={`sidebar-nav-item${active ? ' active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigate(it.view)}
                  >
                    <Icon name={it.icon} className="nav-icon ic" />
                    <span>{it.label}</span>
                  </button>
                )
              })}
              {grp.group === 'Context' && (
                <button
                  type="button"
                  className="sidebar-nav-item"
                  onClick={() => { setAgentPromptsFor(null); setAgentPromptsOpen(true); closeMenu() }}
                >
                  <Icon name="message" className="nav-icon ic" />
                  <span>Agent prompts</span>
                </button>
              )}
            </nav>
          ))}

          {project && (
            <SidebarTodos
              projectId={project.id}
              captureLabel={capture?.type === 'todo' ? captureTitle(capture) : undefined}
            />
          )}
        </div>

        <div className="ab-side-foot">
          {/* P11.3 account chip → now the trigger for the account menu: workspace-level
              destinations (Settings, Team) live here instead of a nav group. */}
          <div className="ab-projsel-wrap" ref={acctMenuRef}>
            <button
              className="ab-projsel"
              type="button"
              aria-haspopup="true"
              aria-expanded={acctMenuOpen}
              aria-label="Account and workspace settings"
              onClick={() => setAcctMenuOpen(v => !v)}
            >
              <span className="pj-mark">{me ? initials(me.user.display_name || me.user.email) : MARK}</span>
              <span className="pj-meta">
                <span className="pj-name">{me ? me.user.display_name : 'Local workspace'}</span>
                <span className="pj-sub">{me ? me.user.email : 'Single-user'}</span>
              </span>
              <Icon name="chevron-down" className="ic-14" />
            </button>
            {acctMenuOpen && (
              <div className="ab-projsel-menu ab-acct-menu" ref={leaveRef}>
                <div className="ab-projsel-empty">
                  {me ? (
                    `Signed in · ${me.memberships[0]?.role ?? 'member'}`
                  ) : (
                    <><HealthDot healthy={apiHealthy} /> Local mode · no sign-in</>
                  )}
                </div>
                {ACCOUNT_MENU.filter(it => it.view !== 'team' || me).map(it => (
                  <button
                    key={it.view}
                    type="button"
                    className="ab-projsel-item ab-acct-item"
                    onClick={() => { setAcctMenuOpen(false); navigate(it.view) }}
                  >
                    <Icon name={it.icon} className="ic-14" />
                    <span>{it.label}</span>
                  </button>
                ))}
                {/* A modal, not a view: About has no project scope and nothing
                    to restore on reload, so it stays out of the nav state. */}
                <button
                  type="button"
                  className="ab-projsel-item ab-acct-item"
                  onClick={() => { setAcctMenuOpen(false); setAboutOpen(true) }}
                >
                  <Icon name="info" className="ic-14" />
                  <span>About</span>
                </button>
                {me && (
                  <button
                    type="button"
                    className="ab-projsel-item ab-acct-item"
                    onClick={() => { setAcctMenuOpen(false); signOut() }}
                  >
                    <Icon name="external" className="ic-14" />
                    <span>Sign out</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="ab-main">
        <header className="ab-topbar">
          <button
            ref={menuBtnRef}
            type="button"
            className="ab-menu-btn"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileMenuOpen}
            aria-controls="ab-sidebar"
            onClick={() => setMobileMenuOpen(v => !v)}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
              <rect y="3" width="18" height="2" rx="1" />
              <rect y="8" width="18" height="2" rx="1" />
              <rect y="13" width="18" height="2" rx="1" />
            </svg>
          </button>
          <div className="ab-tb-titles">
            <h1 className="ab-tb-title" style={{ margin: 0 }}>{title}</h1>
            <div className="ab-tb-sub">{sub}</div>
          </div>
          <div className="ab-tb-spacer" />
          <div className="ab-search-wrap">
            <label className="ab-search">
              <Icon name="search" className="ic-14" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                placeholder="Go to a view…"
                aria-label="Quick navigation"
                aria-expanded={searchOpen && Boolean(searchQuery.trim())}
                aria-controls="ab-search-results"
                autoComplete="off"
                onFocus={() => setSearchOpen(true)}
                onBlur={event => {
                  const wrap = event.currentTarget.closest('.ab-search-wrap')
                  if (!wrap?.contains(event.relatedTarget as Node | null)) setSearchOpen(false)
                }}
                onChange={event => { setSearchQuery(event.target.value); setSearchOpen(true) }}
                onKeyDown={handleSearchKeyDown}
              />
              <kbd>{typeof navigator !== 'undefined' && /Mac/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'}</kbd>
            </label>
            {searchOpen && searchQuery.trim() && (
              <div className="ab-search-results" ref={leaveRef} id="ab-search-results" aria-label="Quick navigation results">
                {searchResults.length === 0 ? (
                  <div className="ab-search-empty">No matching view</div>
                ) : searchResults.map(result => (
                  <button key={result.view} type="button" onClick={() => navigate(result.view)}>
                    <span>{result.label}</span>
                    <small>{result.group}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
          <NotificationsBell projectId={project?.id ?? null} onOpenItem={item => void openNotification(item)} />
          <button className="ab-iconbtn" type="button" onClick={toggleTheme} aria-label="Toggle theme">
            <Icon name={isDark ? 'sun' : 'moon'} className="ic-18" />
          </button>
        </header>

        <main className="ab-content">
          <div className="ab-content-inner">
            <div style={{ minWidth: 0 }}>
              {mainView === 'dashboard' && <Dashboard onSelectProject={p => selectProject(p, { open: true })} onOpenAgentPrompts={p => { setAgentPromptsFor(p); setAgentPromptsOpen(true) }} />}
              {mainView === 'cockpit' && (project ? (
                <CockpitPanel
                  projectId={project.id}
                  agentic={agentic}
                  onClose={() => setMainView('dashboard')}
                  onOpenCanvas={() => setMainView('canvas')}
                  // Same handler the bell uses, so a row about another project
                  // switches project before navigating (#95).
                  onOpenItem={item => void openNotification(item)}
                  onOpenApprovals={() => navigate('approvals')}
                  onOpenTasks={() => navigate('planning', { planningTab: 'tasks' })}
                  onOpenPlanning={tab => navigate('planning', { planningTab: tab })}
                />
              ) : placeholder)}
              {mainView === 'planning' && (project ? (
                <PlanningPanel
                  projectId={project.id}
                  // #183 step 3: /planning/task/:taskId implies the Tasks tab,
                  // same as the #106/#95 routes into it already do. Otherwise,
                  // routed mode reads the tab from the URL's `?tab=` (step 4)
                  // rather than this component's own local planningTab state.
                  initialTab={routed?.detailId ? 'tasks' : routed ? (routed.planningTab ?? 'phases') : planningTab}
                  focusEntityId={planningFocus}
                  capture={capture?.type === 'todo' || capture?.type === 'doc' ? null : capture}
                  onCaptureConsumed={() => setCapture(null)}
                  initialTaskId={routed?.detailId}
                  onTaskSelected={routed?.onSelectDetail}
                  onTabChange={routed?.onPlanningTabChange}
                />
              ) : placeholder)}
              {mainView === 'roadmap' && (project ? <RoadmapPanel projectId={project.id} onOpenPlanning={() => navigate('planning', { planningTab: 'tasks' })} /> : placeholder)}
              {mainView === 'timeline' && (project ? <TimelinePanel projectId={project.id} /> : placeholder)}
              {mainView === 'calendar' && (project ? <CalendarPanel projectId={project.id} onOpenPlanning={() => navigate('planning', { planningTab: 'tasks' })} /> : placeholder)}
              {mainView === 'docs' && (project ? (
                <Suspense fallback={<PanelSkeleton label="Loading docs…" />}>
                  <DocsPanel
                    projectId={project.id} onClose={() => setMainView('dashboard')}
                    captureTitle={capture?.type === 'doc' ? captureTitle(capture) : undefined}
                    initialDocId={routed?.detailId}
                    onDocSelected={routed?.onSelectDetail}
                  />
                </Suspense>
              ) : placeholder)}
              {mainView === 'notes' && (project ? (
                <Suspense fallback={<PanelSkeleton label="Loading notes…" />}>
                  <DocsPanel key="notes" projectId={project.id} docType="note" onClose={() => setMainView('dashboard')} />
                </Suspense>
              ) : placeholder)}
              {mainView === 'canvas' && (project ? <CanvasPanel projectId={project.id} onBack={() => setMainView('cockpit')} /> : placeholder)}
              {agentic && mainView === 'context-pack' && (project ? <ContextPackBuilder projectId={project.id} onClose={() => setMainView('dashboard')} /> : placeholder)}
              {agentic && mainView === 'context-files' && (project ? <ContextFilesPanel projectId={project.id} /> : placeholder)}
              {agentic && mainView === 'preview' && (project ? <MarkdownPreviewPanel projectId={project.id} /> : placeholder)}
              {agentic && mainView === 'approvals' && (project ? (
                <ApprovalQueuePanel
                  projectId={project.id}
                  onClose={() => setMainView('dashboard')}
                  initialApprovalId={routed?.detailId}
                  onSelect={routed?.onSelectDetail}
                />
              ) : placeholder)}
              {agentic && mainView === 'agent-runs' && (project ? <AgentRunsPanel projectId={project.id} /> : placeholder)}
              {mainView === 'reminders' && (project ? <RemindersPanel projectId={project.id} /> : placeholder)}
              {mainView === 'team' && <TeamPanel />}
              {mainView === 'settings' && <SettingsPanel />}
            </div>
          </div>
        </main>
      </div>

      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
      {agentPromptsOpen && (
        <AgentPromptsModal
          onClose={() => setAgentPromptsOpen(false)}
          onOpenSettings={() => { setAgentPromptsOpen(false); navigate('settings') }}
          currentProject={agentPromptsFor ?? project}
        />
      )}
    </div>
  )
}
