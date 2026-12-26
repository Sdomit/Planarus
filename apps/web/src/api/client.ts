import { noteWrite } from './writes'
const BASE = '/api/v1'
export type ProjectMode = 'normal' | 'agentic'

export interface Workspace {
  id: string
  name: string
  slug: string
  description: string | null
  default_project_root: string | null
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  workspace_id: string
  title: string
  slug: string
  summary: string | null
  project_type: string | null
  // Optional temporarily so older cached/test API payloads continue to mean the
  // migration's safe compatibility value: existing projects are Agentic.
  mode?: ProjectMode
  status: string
  priority: string | null
  folder_path: string | null
  created_at: string
  updated_at: string
  archived_at: string | null
}

export interface ContextFile {
  id: string
  project_id: string
  kind: string
  relative_path: string
  checksum: string
  generated_at: string
  pinned: boolean
  last_manual_edit_at: string | null
  token_estimate: number | null
  created_at: string
  updated_at: string
}

export interface RegenOutcome {
  relative_path: string
  kind: string
  status: string
  pinned: boolean
  drifted: boolean
}

export interface RegenReport {
  project_id: string
  generated_at: string
  written: number
  drifted: number
  outcomes: RegenOutcome[]
}

export interface Phase {
  id: string
  project_id: string
  title: string
  description: string | null
  status: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Stage {
  id: string
  phase_id: string
  project_id: string
  title: string
  description: string | null
  status: string
  sort_order: number
  created_at: string
  updated_at: string
}

export type StatusCategory = 'open' | 'done' | 'canceled'

export interface StatusOption {
  id: string | null       // null for built-in canonical statuses
  key: string
  label: string
  category: StatusCategory  // what the column means: roadmap %, reminders, agents
  color: string | null
  sort_order: number
  builtin: boolean
}

export interface Task {
  id: string
  project_id: string
  phase_id: string | null
  stage_id: string | null
  parent_task_id: string | null
  title: string
  description: string | null
  status: string
  priority: string | null
  due_at: string | null
  sort_order: number
  assignee_id: string | null // P16.3 (D33)
  assignee_display: string | null
  created_at: string
  updated_at: string
}

export interface Decision {
  id: string
  project_id: string
  phase_id: string | null
  title: string
  decision: string
  context: string | null
  status: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Risk {
  id: string
  project_id: string
  phase_id: string | null
  title: string
  description: string | null
  severity: string
  status: string
  mitigation: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Blocker {
  id: string
  project_id: string
  task_id: string | null
  title: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface Milestone {
  id: string
  project_id: string
  phase_id: string | null
  title: string
  description: string | null
  status: string
  target_date: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface CalendarEvent {
  id: string
  project_id: string
  phase_id: string | null
  title: string
  description: string | null
  location: string | null
  status: string
  start_at: string
  end_at: string | null
  all_day: boolean
  recurrence: string
  recurrence_until: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

/** A normalized entry in the aggregated calendar feed. */
export interface CalendarItem {
  id: string
  source: 'event' | 'milestone' | 'task'
  ref_id: string
  title: string
  start_at: string
  end_at: string | null
  all_day: boolean
  status: string | null
  phase_id: string | null
  recurring: boolean
}

export interface ProjectCalendar {
  project_id: string
  generated_at: string
  items: CalendarItem[]
}

/** An external calendar link (Google/Microsoft). Never carries tokens. */
export interface CalendarConnection {
  id: string
  project_id: string
  provider: string
  account_email: string
  status: string
  last_synced_at: string | null
  created_at: string
}

export interface SyncResult {
  connection_id: string
  pushed: number
  pulled: number
  status: string
}

export interface ChecklistItem {
  id: string
  task_id: string
  label: string
  done: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Todo {
  id: string
  project_id: string
  parent_id: string | null
  label: string
  done: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Comment {
  id: string
  project_id: string
  entity_type: string
  entity_id: string
  body: string
  author_type: string
  author_id: string | null // P16.3 (D33)
  author_display: string | null
  status: string
  created_at: string
  updated_at: string | null
}

export interface Link {
  id: string
  project_id: string
  entity_type: string
  entity_id: string
  url: string
  title: string | null
  created_at: string
}

/** Derived @mention backlink row (#138/plan 23) — read-only, never authored directly. */
export interface Mention {
  id: string
  project_id: string
  source_doc_id: string
  target_type: string
  target_id: string
  created_at: string
  /** Resolved server-side; null if the doc was since deleted. */
  source_doc_title: string | null
}

/** A constrained, same-project planning relationship (Phase 25). */
export type ConnectionEntityType = 'phase' | 'task' | 'decision' | 'risk' | 'milestone' | 'doc'
export type ConnectionRelationType =
  | 'depends_on'
  | 'implements'
  | 'mitigates'
  | 'contributes_to'
  | 'references'
  | 'related_to'

export interface EntityConnection {
  id: string
  project_id: string
  relation_type: ConnectionRelationType
  source_entity_type: ConnectionEntityType
  source_entity_id: string
  target_entity_type: ConnectionEntityType
  target_entity_id: string
  created_at: string
  updated_at: string
}

export interface EntityConnectionCreate {
  relation_type: ConnectionRelationType
  source_entity_type: ConnectionEntityType
  source_entity_id: string
  target_entity_type: ConnectionEntityType
  target_entity_id: string
}

export interface DocSummary {
  id: string
  project_id: string
  parent_doc_id: string | null
  title: string
  slug: string
  doc_type: string
  editor_format: string
  status: string
  sort_order: number
  version: number
  updated_at: string
  archived_at: string | null
  /** Note-card swatch key (see NOTE_COLORS); null = default surface. */
  color: string | null
  /** Body preview derived from markdown_cache — list responses only. */
  excerpt?: string
}

export interface Doc extends DocSummary {
  editor_format: string
  content_json: string
  markdown_cache: string
  export_relative_path: string | null
  export_checksum: string | null
  exported_at: string | null
  updated_by: string | null // P16.3 (D33)
  updated_by_display: string | null
  created_at: string
}

export interface DocCreate {
  title: string
  doc_type: string
  editor_format?: string
  status?: string
  sort_order?: number
  parent_doc_id?: string | null
  slug?: string | null
  color?: string | null
}

export interface DocUpdate {
  version: number
  title?: string | null
  doc_type?: string | null
  status?: string | null
  sort_order?: number | null
  parent_doc_id?: string | null
  content_json?: string | null
  markdown_cache?: string | null
  archived_at?: string | null
  /**
   * A swatch key. Send null — or the historical "default" sentinel — to clear it.
   * Same for `parent_doc_id` (null moves the doc back to root) and `archived_at`
   * (null un-archives): on these three, sending null clears and omitting the key
   * leaves the value alone. Omit, don't null, when you mean "unchanged" (#156).
   */
  color?: string | null
}

export interface DocExportResponse {
  export_path: string
  was_changed: boolean
  drift_detected: boolean
  checksum: string
}

// --- Read-only Git metadata (Phase 8) --------------------------------------

export interface GitRepoLink {
  project_id: string
  repo_path: string | null
  is_repo: boolean
  current_branch: string | null
  detached: boolean
  last_commit_sha: string | null
  last_commit_subject: string | null
  is_dirty: boolean
  dirty_count: number
  remote_url: string | null
  message: string | null
  checked_at: string
}

// --- Repo cockpit snapshot (Phase 12a) --------------------------------------

export interface GitBranch {
  name: string
  is_current: boolean
  upstream: string | null
  ahead: number | null
  behind: number | null
  gone: boolean
  committed_at: string | null
  ahead_of_default: number | null
  behind_default: number | null
}

export interface GitWorkingTree {
  staged: number
  unstaged: number
  untracked: number
  conflicted: number
  ahead: number | null
  behind: number | null
}

export interface GitSnapshot {
  project_id: string
  repo_path: string | null
  is_repo: boolean
  message: string | null
  checked_at: string
  current_branch: string | null
  detached: boolean
  default_branch: string | null
  last_commit_sha: string | null
  last_commit_subject: string | null
  remote_url: string | null
  branches: GitBranch[]
  branches_total: number
  needs_merge: string[]
  working_tree: GitWorkingTree | null
  last_fetched_at: string | null
}

export interface GitFetchResult {
  project_id: string
  status: 'ok' | 'no_remote' | 'rate_limited' | 'failed'
  message: string | null
  remote: string | null
  snapshot: GitSnapshot | null
}

// Phase 12d: gated, human-clicked commit/merge (PLANARUS_GIT_WRITE_ENABLED).
export interface GitCommitResult {
  project_id: string
  status: 'ok' | 'clean' | 'failed'
  message: string | null
  sha: string | null
  snapshot: GitSnapshot | null
}

export interface GitMergeResult {
  project_id: string
  status: 'ok' | 'dirty' | 'conflict' | 'failed'
  message: string | null
  sha: string | null
  snapshot: GitSnapshot | null
}

// Phase 12d: local folder picker listing (local mode only, control-token gated).
export interface FsDir {
  name: string
  path: string
  is_git: boolean
}

export interface FsListing {
  path: string
  parent: string | null
  is_git: boolean
  dirs: FsDir[]
  roots: string[]
  message: string | null
}

// Phase 12c: read-only open-PR list via the local GitHub CLI (zero stored tokens).
export interface GitPullRequest {
  number: number
  title: string
  state: string
  is_draft: boolean
  head: string | null
  base: string | null
  url: string | null
  author: string | null
  updated_at: string | null
  review_decision: string | null
}

export interface GitPrSummary {
  project_id: string
  status: 'ok' | 'no_gh' | 'no_auth' | 'failed'
  authenticated: boolean
  message: string | null
  prs: GitPullRequest[]
  checked_at: string
}

export interface WorkspaceCreate {
  name: string
  slug: string
  description?: string
}

export interface ProjectCreate {
  workspace_id: string
  title: string
  slug: string
  summary?: string
  status?: string
  folder_path?: string
  mode?: ProjectMode
}

// --- Context Pack Builder (Phase 6A) ---------------------------------------

export interface ContextPackProfile {
  key: string
  version: number
  label: string
  description: string
  default_target: string
  include_git_checklist: boolean
}

export interface ContextPackProfilesResponse {
  target_tools: string[]
  budget_presets: Record<string, number>
  default_budget_preset: string
  profiles: ContextPackProfile[]
}

export interface StructuredSourceItem {
  source_id: string
  label: string
  kind: string
  default_included: boolean
  optional: boolean
  token_estimate: number
}

export interface DocumentSourceItem {
  source_id: string
  doc_id: string
  title: string
  doc_type: string
  status: string
  token_estimate: number
}

export interface GovernanceSourceItem {
  source_id: string
  relative_path: string
  available: boolean
  status: string
  token_estimate: number
}

export interface ContextPackSources {
  project_id: string
  has_folder: boolean
  structured: StructuredSourceItem[]
  documents: DocumentSourceItem[]
  governance: GovernanceSourceItem[]
  warnings: string[]
}

export interface ContextPackSelection {
  document_ids?: string[]
  document_order?: string[]
  pinned_source_ids?: string[]
  excluded_source_ids?: string[]
  include_done_tasks?: boolean
  include_closed_risks?: boolean
  include_resolved_blockers?: boolean
  include_all_decisions?: boolean
  include_audit_slice?: boolean
}

export interface ContextPackPreviewRequest {
  profile: string
  target_tool: string
  budget_preset: string
  objective: string
  selection: ContextPackSelection
  /** Proceed even though a governance file is excluded; the API 409s otherwise. */
  allow_incomplete_governance?: boolean
}

export interface ManifestEntry {
  source_id: string
  label: string
  kind: string
  included: boolean
  truncated: boolean
  pinned: boolean
  flagged: boolean
  token_estimate: number
  version: string
  note: string | null
}

export interface TruncationEntry {
  source_id: string
  reason: string
}

export interface SecretFinding {
  pattern_label: string
  masked_preview: string
  source_ref: string
  count: number
}

export interface ContextPackPreview {
  markdown: string
  pack_checksum: string
  token_estimate: number
  budget_preset: string
  budget_limit: number
  over_budget: boolean
  profile: { key: string; version: number; label: string; include_git_checklist: boolean }
  target_tool: string
  manifest: ManifestEntry[]
  warnings: string[]
  truncations: TruncationEntry[]
  secret_findings: SecretFinding[]
}

// --- Approval Queue (Phase 7A) ---------------------------------------------

export interface ApprovalSummary {
  id: string
  workspace_id: string
  project_id: string
  origin: string
  actor_ref: string | null
  action_type: string
  target_entity_type: string | null
  target_entity_id: string | null
  /** #96: server-resolved title of the target row; null for a create proposal
   * (no target yet) or a target that has since been deleted. */
  target_title?: string | null
  proposed_title?: string | null
  proposed_excerpt?: string | null
  risk_level: string
  status: string
  policy_version: number
  created_at: string
  expires_at: string
  decided_at: string | null
  decided_by: string | null
  decided_by_display: string | null
  applied_at: string | null
  reason: string | null
  failure_reason: string | null
}

export interface DiffEntry {
  field: string
  before: unknown
  after: unknown
}

export interface ApprovalDetail extends ApprovalSummary {
  patch_checksum: string
  diff: DiffEntry[]
  is_expired: boolean
  stale_reason: string | null
  secret_warning: boolean
}

export interface ApprovalAuditEntry {
  id: string
  event_type: string
  actor_type: string
  actor_id: string | null
  actor_display: string | null
  created_at: string
}

export interface ApprovalAutoAcceptSetting {
  project_id: string
  enabled: boolean
}

// --- External API clients (Phase 7C1) --------------------------------------

export interface ApiClientSummary {
  id: string
  workspace_id: string
  key_id: string
  label: string
  can_read: boolean
  can_propose: boolean
  project_ids: string[]
  enabled: boolean
  created_at: string
  expires_at: string
  last_used_at: string | null
  revoked_at: string | null
}

export interface ApiClientCreatePayload {
  label: string
  workspace_id: string
  project_ids: string[]
  can_read: boolean
  can_propose: boolean
  expires_in_days?: number
}

export interface ApiClientCreatedResponse {
  client: ApiClientSummary
  // The raw key — returned exactly once, never stored.
  api_key: string
  warning: string
}

// --- P17.2: MCP connection metadata (Integrations hub) ----------------------

export interface McpToolInfo {
  name: string
  description: string
}

export interface McpInfo {
  server_name: string
  command: string
  args: string[]
  /** Real apps/api path in local mode; null in team mode (no raw-path disclosure). */
  cwd: string | null
  /** Absolute local SQLite URL when safe to share; null in team or network DB mode. */
  database_url: string | null
  capability_env: string
  read_tools: McpToolInfo[]
  propose_tools: McpToolInfo[]
}

/** The GPT Actions OpenAPI contract (loosely typed — the card only touches servers). */
export interface OpenApiContract {
  servers?: { url: string; description?: string }[]
  [key: string]: unknown
}

// --- Phase 9: roadmap / timeline / agent runs / notifications ----------------

export interface RoadmapTaskRollup {
  total: number
  done: number
  in_progress: number
  blocked: number
}

export interface RoadmapStage {
  id: string
  title: string
  status: string
  sort_order: number
  tasks: RoadmapTaskRollup
  pct_done: number
}

export interface RoadmapPhase {
  id: string
  title: string
  status: string
  sort_order: number
  stages: RoadmapStage[]
  tasks: RoadmapTaskRollup
  pct_done: number
}

export interface ProjectRoadmap {
  project_id: string
  generated_at: string
  phases: RoadmapPhase[]
  unphased: RoadmapTaskRollup
  totals: RoadmapTaskRollup
  pct_done: number
}

// (Task/Comment/Doc attribution fields — P16.3 — are declared on their
// interfaces below.)

export interface TimelineEvent {
  id: string
  at: string
  event_type: string
  entity_type: string
  entity_id: string | null
  actor_type: string
  actor_id: string | null
  actor_display: string | null
  label: string
}

export interface ProjectTimeline {
  project_id: string
  generated_at: string
  events: TimelineEvent[]
}

export interface AgentRun {
  id: string
  project_id: string
  agent_family: string
  agent_name: string | null
  mode: string | null
  status: string
  summary: string | null
  started_at: string
  ended_at: string | null
  created_at: string
  updated_at: string
}

export interface AgentRunAnalytics {
  project_id: string
  generated_at: string
  total: number
  by_family: Record<string, number>
  by_status: Record<string, number>
  by_mode: Record<string, number>
  success_rate: number | null
  avg_duration_minutes: number | null
  last_run_at: string | null
}

export interface McpActivity {
  actor_ref: string
  project_id: string
  project_title: string
  tool_name: string
  last_seen_at: string
}

export interface NotificationItem {
  id: string
  kind: string
  severity: string
  title: string
  detail: string | null
  project_id: string
  project_title: string
  at: string
}

export interface NotificationFeed {
  generated_at: string
  items: NotificationItem[]
}

export interface NotificationRule {
  id: string
  project_id: string
  channel: string
  trigger_type: string
  enabled: boolean
  to_email: string
  threshold_hours: number
  created_at: string
  updated_at: string
}

export interface EmailLogEntry {
  id: string
  project_id: string
  rule_id: string | null
  to_email: string
  subject: string
  status: string
  error: string | null
  sent_at: string
  created_at: string
}

export interface ReminderOutcome {
  rule_id: string
  status: string
  reason: string | null
  email_log_id: string | null
}

export interface ReminderSendResult {
  project_id: string
  sent: number
  skipped: number
  failed: number
  outcomes: ReminderOutcome[]
}

// --- Runtime settings (Phase 9B) --------------------------------------------

export interface AppSettings {
  // switch tier (editable)
  email_enabled: boolean
  email_from: string
  external_api_active: boolean
  lan_mode_active: boolean
  registration_open: boolean // P16.1 (D30): accept password self-registration
  backup_enabled: boolean // P18.0 (D44): verified local DB backups, opt-in
  backup_retention: number // how many backups to keep (newest N)
  backup_offsite: boolean // P18.4 (D44): also push each backup to object storage
  // ceiling tier (env-owned, read-only status)
  external_api_permitted_by_env: boolean
  external_api_hosts_configured: boolean
  email_smtp_loopback: boolean
  lan_permitted_by_env: boolean
  lan_hosts_configured: boolean
  auth_enabled_by_env: boolean
  auth_password_enabled_by_env: boolean
  backup_supported: boolean // P18.0 (D42): file-snapshot backup is SQLite-only
  backup_dir_configured: boolean
  backup_offsite_supported: boolean // storage backend is not "local"
}

export interface AppSettingsUpdate {
  email_enabled?: boolean
  email_from?: string
  external_api_active?: boolean
  lan_mode_active?: boolean
  registration_open?: boolean
  backup_enabled?: boolean
  backup_retention?: number // server validates 1–365
  backup_offsite?: boolean
}

// --- Verified database backups (Phase 18) ------------------------------------

export interface BackupFile {
  name: string
  size_bytes: number
  created_at: string
}

export interface BackupResult {
  backup: BackupFile
  pruned: number
  // P18.4: where the off-site copy landed, or why it didn't. The push is
  // best-effort — a failure here still means a good verified local backup.
  offsite: string | null
  offsite_error: string | null
}

// P11.3 (hosted/LAN auth). The auth surface 404s when PLANARUS_AUTH_ENABLED
// is off — the UI treats that as "local single-user mode" and shows nothing.
export interface AuthUser {
  id: string
  email: string
  display_name: string
  is_active: boolean
  is_admin?: boolean // P16.1 (D29): server-admin flag, account plane only
  created_at: string
  updated_at: string
}

export interface AuthMembership {
  workspace_id: string
  role: string
}

export interface AuthMe {
  user: AuthUser
  memberships: AuthMembership[]
  // P16.1: true while the account runs on an admin-issued temp password.
  password_must_change?: boolean
}

// P16.2 — Team surface: workspace members (P10.1 API, first UI here) and the
// server-admin account roster (P16.1 admin plane).
/** An account a workspace owner could add — no membership row exists yet. */
export interface MemberCandidate {
  email: string
  display_name: string
}

export interface MemberRead {
  id: string
  workspace_id: string
  user_id: string
  email: string
  display_name: string
  role: string
  created_at: string
  updated_at: string
}

export interface AdminUser {
  id: string
  email: string
  display_name: string
  is_admin: boolean
  is_active: boolean
  created_at: string
  last_seen_at: string | null
  memberships: AuthMembership[]
}

export interface AdminUserCreated {
  user: AdminUser
  temp_password: string
}

// P17.3: outbound webhooks.
export interface WebhookSubscription {
  id: string
  workspace_id: string
  target_url: string
  event_kinds: string[]
  project_ids: string[]
  format: string
  enabled: boolean
  failure_count: number
  created_at: string
  disabled_at: string | null
}

export interface WebhookCreatePayload {
  workspace_id: string
  target_url: string
  event_kinds?: string[]
  project_ids?: string[]
  format?: string
}

export interface WebhookCreated {
  subscription: WebhookSubscription
  secret: string
}

export interface WebhookDelivery {
  id: string
  subscription_id: string
  event_kind: string
  event_id: string | null
  status: string
  status_code: number | null
  error: string | null
  attempt: number
  created_at: string
  delivered_at: string | null
}

export interface AppInfo {
  name: string
  version: string
  phase: string
  /** This machine's LAN address, or null when it has no local-network route. */
  lan_ip: string | null
}

// Reads already on the wire, so callers that ask for the same thing at the same
// time share one response. A write empties it: later reads must not see older data.
const inFlight = new Map<string, Promise<unknown>>()

function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (init?.method && init.method !== 'GET') return write<T>(path, init)
  if (init) return send<T>(path, init)
  const shared = inFlight.get(path)
  if (shared) return shared as Promise<T>
  const sent = send<T>(path).finally(() => {
    if (inFlight.get(path) === sent) inFlight.delete(path)
  })
  inFlight.set(path, sent)
  return sent
}

async function write<T>(path: string, init: RequestInit): Promise<T> {
  // A presence heartbeat is a POST every 10s that changes nothing a view shows.
  if (path.includes('/presence')) return send<T>(path, init)
  const changed = () => { inFlight.clear(); noteWrite() }
  changed()
  try {
    return await send<T>(path, init)
  } finally {
    changed()
  }
}

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  // init is spread FIRST so the headers merge below always wins — a caller-supplied
  // headers object (e.g. controlRequest's token) must add to, not replace, the
  // Content-Type. The old order dropped Content-Type on every body-carrying
  // control call and FastAPI 422'd the raw text/plain body.
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${res.status}: ${text}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

/** A bounded list plus the paging facts the server sends in headers (#103).
 *
 * The approvals list body is a bare array, so `X-Total-Count` / `X-Has-More`
 * are how a caller tells a complete page from a clipped one. Without this the
 * server-side cap would be a silent truncation in the UI. */
export interface Paged<T> {
  items: T[]
  total: number
  hasMore: boolean
}

async function requestPaged<T>(path: string, init?: RequestInit): Promise<Paged<T>> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`${res.status}: ${text}`)
  }
  const items = (await res.json()) as T[]
  const total = Number(res.headers.get('X-Total-Count') ?? items.length)
  return {
    items,
    total: Number.isFinite(total) ? total : items.length,
    hasMore: res.headers.get('X-Has-More') === 'true',
  }
}

// Local control token (Phase 7A): fetched once from the loopback API and attached
// to every state-changing approval call. Held in memory only — never persisted.
let _localToken: string | null = null

export function _resetLocalTokenForTests(): void {
  _localToken = null
}

async function getLocalToken(): Promise<string> {
  if (_localToken) return _localToken
  const res = await fetch(`${BASE}/local-session`)
  if (!res.ok) throw new Error(`local session unavailable (${res.status})`)
  const data = (await res.json()) as { token: string }
  _localToken = data.token
  return _localToken
}

async function controlRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getLocalToken()
  return request<T>(path, {
    ...init,
    headers: { ...init?.headers, 'X-Planarus-Local-Token': token },
  })
}

// P11.2 (D27): doc presence / advisory soft-lock. The surface 404s when hosted
// auth is off, so these are dormant in local single-user mode.
export interface PresenceEntry {
  user_id: string
  display_name: string
  mode: string
  idle_seconds: number
}

export interface PresenceView {
  entries: PresenceEntry[]
  editor_user_id: string | null
  you: string
  ttl_seconds: number
}

export const api = {
  auth: {
    me: () => request<AuthMe>('/auth/me'),
    status: () => request<{ needs_setup: boolean }>('/auth/status'),
    passwordLogin: (email: string, password: string) =>
      request<AuthMe>('/auth/password/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    passwordRegister: (email: string, password: string, displayName?: string) =>
      request<AuthMe>('/auth/password/register', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          ...(displayName ? { display_name: displayName } : {}),
        }),
      }),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
    passwordChange: (currentPassword: string, newPassword: string) =>
      request<void>('/auth/password/change', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      }),
  },
  // Workspace member management (owner-gated server-side; 404s when auth off).
  members: {
    list: (workspaceId: string) =>
      request<MemberRead[]>(`/workspaces/${workspaceId}/members`),
    candidates: (workspaceId: string) =>
      request<MemberCandidate[]>(`/workspaces/${workspaceId}/member-candidates`),
    add: (workspaceId: string, email: string, role: string) =>
      request<MemberRead>(`/workspaces/${workspaceId}/members`, {
        method: 'POST',
        body: JSON.stringify({ email, role }),
      }),
    setRole: (workspaceId: string, userId: string, role: string) =>
      request<MemberRead>(`/workspaces/${workspaceId}/members/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    remove: (workspaceId: string, userId: string) =>
      request<void>(`/workspaces/${workspaceId}/members/${userId}`, {
        method: 'DELETE',
      }),
  },
  // P16.1 admin plane (server admins only; 404s when auth off). Mutations are
  // control-token-gated like the other management writes; temp passwords are
  // shown once and never persisted by the client.
  admin: {
    users: () => request<AdminUser[]>('/admin/users'),
    unclaimedWorkspaces: () => request<Workspace[]>('/admin/workspaces/unclaimed'),
    createUser: (email: string, displayName?: string) =>
      controlRequest<AdminUserCreated>('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          email,
          ...(displayName ? { display_name: displayName } : {}),
        }),
      }),
    resetPassword: (userId: string) =>
      controlRequest<{ temp_password: string }>(
        `/admin/users/${userId}/reset-password`,
        { method: 'POST' },
      ),
    deactivate: (userId: string) =>
      controlRequest<AdminUser>(`/admin/users/${userId}/deactivate`, { method: 'POST' }),
    reactivate: (userId: string) =>
      controlRequest<AdminUser>(`/admin/users/${userId}/reactivate`, { method: 'POST' }),
    setAdmin: (userId: string, isAdmin: boolean) =>
      controlRequest<AdminUser>(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_admin: isAdmin }),
      }),
  },
  workspaces: {
    list: () => request<Workspace[]>('/workspaces'),
    create: (data: WorkspaceCreate) =>
      request<Workspace>('/workspaces', { method: 'POST', body: JSON.stringify(data) }),
  },
  projects: {
    list: (workspaceId?: string, includeArchived = false) => {
      const q = new URLSearchParams()
      if (workspaceId) q.set('workspace_id', workspaceId)
      if (includeArchived) q.set('include_archived', 'true')
      const qs = q.toString()
      return request<Project[]>(`/projects${qs ? `?${qs}` : ''}`)
    },
    create: (data: ProjectCreate) =>
      request<Project>('/projects', { method: 'POST', body: JSON.stringify(data) }),
    get: (id: string) => request<Project>(`/projects/${id}`),
    update: (id: string, data: Partial<Pick<Project, 'title' | 'summary' | 'status' | 'priority' | 'folder_path'>>) =>
      request<Project>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    changeMode: (id: string, mode: ProjectMode, confirmationTitle: string) =>
      request<Project>(`/projects/${id}/mode`, {
        method: 'POST', body: JSON.stringify({ mode, confirmation_title: confirmationTitle }),
      }),
    archive: (id: string) => request<Project>(`/projects/${id}/archive`, { method: 'POST' }),
    unarchive: (id: string) => request<Project>(`/projects/${id}/unarchive`, { method: 'POST' }),
    duplicate: (id: string) => request<Project>(`/projects/${id}/duplicate`, { method: 'POST' }),
    // P17.6: round-trippable JSON export / import.
    export: (id: string) => request<Record<string, unknown>>(`/projects/${id}/export`),
    import: (workspaceId: string, data: Record<string, unknown>) =>
      request<Project>('/projects/import', {
        method: 'POST',
        body: JSON.stringify({ workspace_id: workspaceId, data }),
      }),
    remove: (id: string) => request<void>(`/projects/${id}`, { method: 'DELETE' }),
  },
  phases: {
    list: (projectId: string) => request<Phase[]>(`/projects/${projectId}/phases`),
    create: (projectId: string, data: { title: string; status?: string }) =>
      request<Phase>(`/projects/${projectId}/phases`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Phase, 'title' | 'description' | 'status'>>) =>
      request<Phase>(`/phases/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/phases/${id}`, { method: 'DELETE' }),
    reorder: (projectId: string, ids: string[]) =>
      request<Phase[]>(`/projects/${projectId}/phases/reorder`, { method: 'POST', body: JSON.stringify({ ids }) }),
  },
  stages: {
    list: (projectId: string) => request<Stage[]>(`/projects/${projectId}/stages`),
    create: (projectId: string, data: { title: string; phase_id: string; status?: string }) =>
      request<Stage>(`/projects/${projectId}/stages`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Stage, 'title' | 'status'>>) =>
      request<Stage>(`/stages/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  },
  tasks: {
    list: (projectId: string) => request<Task[]>(`/projects/${projectId}/tasks`),
    create: (
      projectId: string,
      data: {
        title: string
        status?: string
        priority?: string
        phase_id?: string
        stage_id?: string
        parent_task_id?: string
        assignee_id?: string | null
        due_at?: string
      },
    ) =>
      request<Task>(`/projects/${projectId}/tasks`, { method: 'POST', body: JSON.stringify(data) }),
    update: (
      id: string,
      data: Partial<Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'phase_id' | 'stage_id' | 'due_at' | 'parent_task_id' | 'assignee_id'>>,
    ) =>
      request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
    reorder: (projectId: string, ids: string[]) =>
      request<Task[]>(`/projects/${projectId}/tasks/reorder`, { method: 'POST', body: JSON.stringify({ ids }) }),
  },
  statusOptions: {
    list: (projectId: string, entityType = 'task') =>
      request<StatusOption[]>(`/projects/${projectId}/status-options?entity_type=${entityType}`),
    create: (projectId: string, data: { entity_type: string; label: string; category?: StatusCategory; color?: string }) =>
      request<StatusOption>(`/projects/${projectId}/status-options`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: { label?: string; category?: StatusCategory; color?: string | null }) =>
      request<StatusOption>(`/status-options/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    reorder: (projectId: string, entityType: string, ids: string[]) =>
      request<StatusOption[]>(`/projects/${projectId}/status-options/reorder?entity_type=${entityType}`, {
        method: 'POST', body: JSON.stringify({ ids }),
      }),
    remove: (id: string) => request<void>(`/status-options/${id}`, { method: 'DELETE' }),
  },
  decisions: {
    list: (projectId: string) => request<Decision[]>(`/projects/${projectId}/decisions`),
    create: (projectId: string, data: { title: string; decision: string; status?: string; phase_id?: string }) =>
      request<Decision>(`/projects/${projectId}/decisions`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<Pick<Decision, 'title' | 'decision' | 'context' | 'status' | 'phase_id'>>) =>
      request<Decision>(`/decisions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/decisions/${id}`, { method: 'DELETE' }),
    reorder: (projectId: string, ids: string[]) =>
      request<Decision[]>(`/projects/${projectId}/decisions/reorder`, { method: 'POST', body: JSON.stringify({ ids }) }),
  },
  risks: {
    list: (projectId: string) => request<Risk[]>(`/projects/${projectId}/risks`),
    create: (projectId: string, data: { title: string; severity: string; status?: string; phase_id?: string }) =>
      request<Risk>(`/projects/${projectId}/risks`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Risk, 'title' | 'description' | 'severity' | 'status' | 'mitigation' | 'phase_id'>>) =>
      request<Risk>(`/risks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/risks/${id}`, { method: 'DELETE' }),
    reorder: (projectId: string, ids: string[]) =>
      request<Risk[]>(`/projects/${projectId}/risks/reorder`, { method: 'POST', body: JSON.stringify({ ids }) }),
  },
  blockers: {
    list: (projectId: string) => request<Blocker[]>(`/projects/${projectId}/blockers`),
    create: (projectId: string, data: { title: string; status?: string }) =>
      request<Blocker>(`/projects/${projectId}/blockers`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: Partial<Pick<Blocker, 'title' | 'description' | 'status' | 'task_id'>>) =>
      request<Blocker>(`/blockers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/blockers/${id}`, { method: 'DELETE' }),
  },
  milestones: {
    list: (projectId: string) => request<Milestone[]>(`/projects/${projectId}/milestones`),
    create: (projectId: string, data: { title: string; status?: string; target_date?: string; phase_id?: string }) =>
      request<Milestone>(`/projects/${projectId}/milestones`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Milestone, 'title' | 'description' | 'status' | 'target_date' | 'phase_id'>>) =>
      request<Milestone>(`/milestones/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/milestones/${id}`, { method: 'DELETE' }),
    reorder: (projectId: string, ids: string[]) =>
      request<Milestone[]>(`/projects/${projectId}/milestones/reorder`, { method: 'POST', body: JSON.stringify({ ids }) }),
  },
  todos: {
    list: (projectId: string) => request<Todo[]>(`/projects/${projectId}/todos`),
    create: (projectId: string, data: { label: string; parent_id?: string | null }) =>
      request<Todo>(`/projects/${projectId}/todos`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Todo, 'label' | 'done' | 'parent_id' | 'sort_order'>>) =>
      request<Todo>(`/todos/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/todos/${id}`, { method: 'DELETE' }),
  },
  calendarEvents: {
    list: (projectId: string) => request<CalendarEvent[]>(`/projects/${projectId}/calendar-events`),
    create: (
      projectId: string,
      data: {
        title: string
        start_at: string
        end_at?: string | null
        all_day?: boolean
        status?: string
        description?: string
        location?: string
        phase_id?: string
        recurrence?: string
        recurrence_until?: string | null
      },
    ) =>
      request<CalendarEvent>(`/projects/${projectId}/calendar-events`, { method: 'POST', body: JSON.stringify(data) }),
    update: (
      id: string,
      data: Partial<Pick<CalendarEvent, 'title' | 'start_at' | 'end_at' | 'all_day' | 'status' | 'description' | 'location' | 'phase_id' | 'recurrence' | 'recurrence_until'>>,
    ) =>
      request<CalendarEvent>(`/calendar-events/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) =>
      request<void>(`/calendar-events/${id}`, { method: 'DELETE' }),
  },
  calendar: {
    get: (projectId: string, params?: { from?: string; to?: string }) => {
      const q = new URLSearchParams()
      if (params?.from) q.set('from', params.from)
      if (params?.to) q.set('to', params.to)
      const qs = q.toString()
      return request<ProjectCalendar>(`/projects/${projectId}/calendar${qs ? `?${qs}` : ''}`)
    },
    /** Direct download URL for the .ics export (goes through the /api proxy). */
    icsHref: (projectId: string, params?: { from?: string; to?: string }) => {
      const q = new URLSearchParams()
      if (params?.from) q.set('from', params.from)
      if (params?.to) q.set('to', params.to)
      const qs = q.toString()
      return `${BASE}/projects/${projectId}/calendar.ics${qs ? `?${qs}` : ''}`
    },
  },
  calendarSync: {
    providers: () => request<{ providers: string[] }>(`/calendar-sync/providers`),
    connections: (projectId: string) =>
      request<CalendarConnection[]>(`/projects/${projectId}/calendar-connections`),
    connect: (provider: string, projectId: string, redirectUri: string) =>
      request<{ authorize_url: string }>(
        `/calendar-sync/${provider}/connect?project_id=${encodeURIComponent(projectId)}&redirect_uri=${encodeURIComponent(redirectUri)}`,
      ),
    disconnect: (id: string) => request<void>(`/calendar-connections/${id}`, { method: 'DELETE' }),
    sync: (id: string) => request<SyncResult>(`/calendar-connections/${id}/sync`, { method: 'POST' }),
    /** The OAuth callback URL to register with the provider (same-origin, proxied). */
    callbackUrl: (provider: string) => `${window.location.origin}${BASE}/calendar-sync/${provider}/callback`,
  },
  checklistItems: {
    list: (taskId: string) => request<ChecklistItem[]>(`/tasks/${taskId}/checklist-items`),
    create: (taskId: string, data: { label: string; done?: boolean }) =>
      request<ChecklistItem>(`/tasks/${taskId}/checklist-items`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<ChecklistItem, 'label' | 'done'>>) =>
      request<ChecklistItem>(`/checklist-items/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/checklist-items/${id}`, { method: 'DELETE' }),
  },
  comments: {
    list: (projectId: string, params?: { entity_type?: string; entity_id?: string }) => {
      const q = new URLSearchParams()
      if (params?.entity_type) q.set('entity_type', params.entity_type)
      if (params?.entity_id) q.set('entity_id', params.entity_id)
      const qs = q.toString()
      return request<Comment[]>(`/projects/${projectId}/comments${qs ? `?${qs}` : ''}`)
    },
    create: (projectId: string, data: { entity_type: string; entity_id: string; body: string }) =>
      request<Comment>(`/projects/${projectId}/comments`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Pick<Comment, 'body' | 'status'>>) =>
      request<Comment>(`/comments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/comments/${id}`, { method: 'DELETE' }),
  },
  links: {
    list: (projectId: string, params?: { entity_type?: string; entity_id?: string }) => {
      const q = new URLSearchParams()
      if (params?.entity_type) q.set('entity_type', params.entity_type)
      if (params?.entity_id) q.set('entity_id', params.entity_id)
      const qs = q.toString()
      return request<Link[]>(`/projects/${projectId}/links${qs ? `?${qs}` : ''}`)
    },
    create: (projectId: string, data: { entity_type: string; entity_id: string; url: string; title?: string }) =>
      request<Link>(`/projects/${projectId}/links`, { method: 'POST', body: JSON.stringify(data) }),
  },
  mentions: {
    /** No create/update — derived from a doc's content_json on save (plan 23). */
    list: (projectId: string, params?: { target_type?: string; target_id?: string; source_doc_id?: string }) => {
      const q = new URLSearchParams()
      if (params?.target_type) q.set('target_type', params.target_type)
      if (params?.target_id) q.set('target_id', params.target_id)
      if (params?.source_doc_id) q.set('source_doc_id', params.source_doc_id)
      const qs = q.toString()
      return request<Mention[]>(`/projects/${projectId}/mentions${qs ? `?${qs}` : ''}`)
    },
  },
  connections: {
    list: (projectId: string, params?: { entity_type?: ConnectionEntityType; entity_id?: string }) => {
      const q = new URLSearchParams()
      if (params?.entity_type) q.set('entity_type', params.entity_type)
      if (params?.entity_id) q.set('entity_id', params.entity_id)
      const qs = q.toString()
      return request<EntityConnection[]>(`/projects/${projectId}/connections${qs ? `?${qs}` : ''}`)
    },
    create: (projectId: string, data: EntityConnectionCreate) =>
      request<EntityConnection>(`/projects/${projectId}/connections`, { method: 'POST', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/entity-connections/${id}`, { method: 'DELETE' }),
  },
  docs: {
    list: (projectId: string, params?: { doc_type?: string; status?: string; include_archived?: boolean; q?: string }) => {
      const q = new URLSearchParams()
      if (params?.doc_type) q.set('doc_type', params.doc_type)
      if (params?.status) q.set('status', params.status)
      if (params?.include_archived) q.set('include_archived', 'true')
      if (params?.q?.trim()) q.set('q', params.q.trim())
      const qs = q.toString()
      return request<DocSummary[]>(`/projects/${projectId}/docs${qs ? `?${qs}` : ''}`)
    },
    // #138 pointed document *content* at this id: a mention chip's `targetId` and
    // a childPage's `docId` come from content_json, which pasted HTML and the MCP
    // propose path can both set. An un-encoded id like "../../admin/users" would
    // make the browser issue an authenticated same-origin GET the app never
    // intended, so the id is escaped rather than trusted to be a plain slug.
    get: (id: string) => request<Doc>(`/docs/${encodeURIComponent(id)}`),
    create: (projectId: string, data: DocCreate) =>
      request<Doc>(`/projects/${projectId}/docs`, { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: DocUpdate) =>
      request<Doc>(`/docs/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/docs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    exportMarkdown: (id: string) =>
      request<DocExportResponse>(`/docs/${encodeURIComponent(id)}/export-markdown`, { method: 'POST' }),
    presenceBeat: (id: string, mode: 'viewing' | 'editing') =>
      request<PresenceView>(`/docs/${encodeURIComponent(id)}/presence`, { method: 'PUT', body: JSON.stringify({ mode }) }),
    presenceGet: (id: string) => request<PresenceView>(`/docs/${encodeURIComponent(id)}/presence`),
    presenceLeave: (id: string) =>
      request<void>(`/docs/${encodeURIComponent(id)}/presence`, { method: 'DELETE' }),
  },
  contextFiles: {
    list: (projectId: string) =>
      request<ContextFile[]>(`/context-files?project_id=${projectId}`),
    regenerate: (projectId: string) =>
      request<RegenReport>(`/projects/${projectId}/context/regenerate`, { method: 'POST' }),
    setPinned: (id: string, pinned: boolean) =>
      request<ContextFile>(`/context-files/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ pinned }),
      }),
    content: (id: string) =>
      request<{ relative_path: string; content: string | null; drifted: boolean }>(
        `/context-files/${id}/content`,
      ),
    diff: (id: string) =>
      request<{ relative_path: string; diff: string }>(`/context-files/${id}/diff`),
    // Records the on-disk content as this file's state and pins it, so the pack
    // stops excluding it and the next regeneration cannot overwrite it (#98).
    adopt: (id: string) =>
      request<ContextFile>(`/context-files/${id}/adopt`, { method: 'POST' }),
  },
  git: {
    get: (projectId: string) => request<GitRepoLink>(`/projects/${projectId}/git`),
    snapshot: (projectId: string) => request<GitSnapshot>(`/projects/${projectId}/git/snapshot`),
    // Phase 12c: read-only, click-triggered (never polled); gh keyring holds the credential.
    prs: (projectId: string) => request<GitPrSummary>(`/projects/${projectId}/git/prs`),
    // Phase 12b: the one outbound action — control-token-gated, so it goes
    // through controlRequest (attaches X-Planarus-Local-Token).
    fetchNow: (projectId: string) =>
      controlRequest<GitFetchResult>(`/projects/${projectId}/git/fetch`, { method: 'POST' }),
    // Phase 12d: working-tree actions — control-token gated here, env-gated
    // (PLANARUS_GIT_WRITE_ENABLED) server-side; a 409 message explains how.
    commit: (projectId: string, message: string) =>
      controlRequest<GitCommitResult>(`/projects/${projectId}/git/commit`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      }),
    merge: (projectId: string, branch: string) =>
      controlRequest<GitMergeResult>(`/projects/${projectId}/git/merge`, {
        method: 'POST',
        body: JSON.stringify({ branch }),
      }),
  },
  fs: {
    // Phase 12d: directory names only, local mode only, for the folder picker.
    dirs: (path?: string) =>
      controlRequest<FsListing>(`/fs/dirs${path ? `?path=${encodeURIComponent(path)}` : ''}`),
  },
  contextPack: {
    profiles: () => request<ContextPackProfilesResponse>('/context-pack/profiles'),
    sources: (projectId: string) =>
      request<ContextPackSources>(`/projects/${projectId}/context-pack/sources`),
    preview: (projectId: string, body: ContextPackPreviewRequest) =>
      request<ContextPackPreview>(`/projects/${projectId}/context-pack/preview`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
  approvals: {
    localSession: () => request<{ token: string }>('/local-session'),
    autoAccept: (projectId: string) =>
      request<ApprovalAutoAcceptSetting>(`/approvals/auto-accept?project_id=${encodeURIComponent(projectId)}`),
    setAutoAccept: (projectId: string, enabled: boolean) =>
      controlRequest<ApprovalAutoAcceptSetting>(`/approvals/auto-accept?project_id=${encodeURIComponent(projectId)}`, {
        method: 'PUT', body: JSON.stringify({ enabled }),
      }),
    list: (projectId?: string, status?: string) => {
      const q = new URLSearchParams()
      if (projectId) q.set('project_id', projectId)
      if (status) q.set('status', status)
      const qs = q.toString()
      return request<ApprovalSummary[]>(`/approvals${qs ? `?${qs}` : ''}`)
    },
    /** #103: the queue view, which needs history as well as pending, and so
     * needs to know when the server's cap clipped the page. */
    listPaged: (projectId?: string, status?: string, limit?: number, offset?: number) => {
      const q = new URLSearchParams()
      if (projectId) q.set('project_id', projectId)
      if (status) q.set('status', status)
      if (limit != null) q.set('limit', String(limit))
      if (offset != null) q.set('offset', String(offset))
      const qs = q.toString()
      return requestPaged<ApprovalSummary>(`/approvals${qs ? `?${qs}` : ''}`)
    },
    get: (id: string) => request<ApprovalDetail>(`/approvals/${id}`),
    audit: (id: string) => request<ApprovalAuditEntry[]>(`/approvals/${id}/audit`),
    approve: (id: string) =>
      controlRequest<ApprovalSummary>(`/approvals/${id}/approve`, { method: 'POST' }),
    reject: (id: string, reason?: string) =>
      controlRequest<ApprovalSummary>(`/approvals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason ?? null }),
      }),
    apply: (id: string) =>
      controlRequest<ApprovalSummary>(`/approvals/${id}/apply`, { method: 'POST' }),
    invalidate: (id: string) =>
      controlRequest<ApprovalSummary>(`/approvals/${id}/invalidate`, { method: 'POST' }),
  },
  // External API client (machine key) management — local-human only. Every call
  // is local-control-gated, so all three go through controlRequest. The raw key is
  // returned only by create() and is never persisted by the client.
  apiClients: {
    list: (workspaceId?: string) =>
      controlRequest<ApiClientSummary[]>(
        `/api-clients${workspaceId ? `?workspace_id=${workspaceId}` : ''}`,
      ),
    create: (data: ApiClientCreatePayload) =>
      controlRequest<ApiClientCreatedResponse>('/api-clients', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    revoke: (id: string) =>
      controlRequest<ApiClientSummary>(`/api-clients/${id}/revoke`, { method: 'POST' }),
  },
  // P17.2: read-only MCP connection metadata for the Integrations hub.
  integrations: {
    mcp: () => request<McpInfo>('/integrations/mcp'),
    gptOpenapi: (profile: 'readonly' | 'read_propose' = 'readonly') =>
      request<OpenApiContract>(`/integrations/gpt-openapi?profile=${profile}`),
  },
  // P17.3: outbound webhook management — control-token-gated (local-human only).
  webhooks: {
    list: (workspaceId?: string) =>
      controlRequest<WebhookSubscription[]>(
        `/webhooks${workspaceId ? `?workspace_id=${workspaceId}` : ''}`,
      ),
    create: (data: WebhookCreatePayload) =>
      controlRequest<WebhookCreated>('/webhooks', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    remove: (id: string) =>
      controlRequest<void>(`/webhooks/${id}`, { method: 'DELETE' }),
    deliveries: (id: string) =>
      controlRequest<WebhookDelivery[]>(`/webhooks/${id}/deliveries`),
    test: (id: string) =>
      controlRequest<WebhookDelivery>(`/webhooks/${id}/test`, { method: 'POST' }),
    redeliver: (deliveryId: string) =>
      controlRequest<WebhookDelivery>(`/webhooks/deliveries/${deliveryId}/redeliver`, {
        method: 'POST',
      }),
  },
  // --- Phase 9 ----------------------------------------------------------------
  roadmap: {
    get: (projectId: string) => request<ProjectRoadmap>(`/projects/${projectId}/roadmap`),
  },
  timeline: {
    get: (projectId: string, limit = 100) =>
      request<ProjectTimeline>(`/projects/${projectId}/timeline?limit=${limit}`),
  },
  agentRuns: {
    list: (projectId: string) => request<AgentRun[]>(`/projects/${projectId}/agent-runs`),
    create: (
      projectId: string,
      data: Partial<Pick<AgentRun, 'agent_family' | 'agent_name' | 'mode' | 'status' | 'summary'>>,
    ) =>
      request<AgentRun>(`/projects/${projectId}/agent-runs`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<Pick<AgentRun, 'agent_family' | 'agent_name' | 'mode' | 'status' | 'summary' | 'ended_at'>>,
    ) => request<AgentRun>(`/agent-runs/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    analytics: (projectId: string) =>
      request<AgentRunAnalytics>(`/projects/${projectId}/agent-runs/analytics`),
  },
  mcpActivity: {
    list: () => request<McpActivity[]>('/mcp-activity'),
  },
  notifications: {
    feed: (projectId?: string | null) =>
      request<NotificationFeed>(
        `/notifications${projectId ? `?project_id=${projectId}` : ''}`,
      ),
  },
  notificationRules: {
    list: (projectId: string) =>
      request<NotificationRule[]>(`/projects/${projectId}/notification-rules`),
    // Rule writes configure where outbound email goes → local-control-gated.
    create: (
      projectId: string,
      data: { to_email: string; trigger_type?: string; threshold_hours?: number; enabled?: boolean },
    ) =>
      controlRequest<NotificationRule>(`/projects/${projectId}/notification-rules`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<Pick<NotificationRule, 'trigger_type' | 'enabled' | 'to_email' | 'threshold_hours'>>,
    ) =>
      controlRequest<NotificationRule>(`/notification-rules/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },
  reminders: {
    // Sending has a side effect outside the app (SMTP) → local-control-gated.
    send: (projectId: string) =>
      controlRequest<ReminderSendResult>(`/projects/${projectId}/reminders/send`, {
        method: 'POST',
      }),
    emailLog: (projectId: string, limit = 50) =>
      request<EmailLogEntry[]>(`/projects/${projectId}/email-log?limit=${limit}`),
  },
  info: {
    get: () => request<AppInfo>('/info'),
  },
  // Runtime settings (Phase 9B). GET is a plain local read; PUT changes a
  // connection's effective state → local-control-gated.
  settings: {
    get: () => request<AppSettings>('/settings'),
    update: (data: AppSettingsUpdate) =>
      controlRequest<AppSettings>('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  },

  // P18.2: a backup is a server-management action, so both routes are
  // control-token + server-admin gated — even the listing goes through
  // controlRequest, unlike most GETs.
  backups: {
    list: () => controlRequest<BackupFile[]>('/backups'),
    create: () => controlRequest<BackupResult>('/backups', { method: 'POST' }),
  },
}
