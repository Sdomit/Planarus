import { useState, type ReactNode } from 'react'
import {
  api, Project, Task, Risk, Milestone, Decision,
  type Blocker, type NotificationItem, type ProjectRoadmap, type TimelineEvent,
} from '../api/client'
import { PanelSkeleton } from './PanelSkeleton'
import { useView } from './useView'
import { StatusBadge } from './StatusBadge'
import { Icon } from './Icon'
import GitSnapshotPanel from './GitSnapshotPanel'
import NeedsAttention from './NeedsAttention'
import type { TabKey as PlanningTabKey } from './PlanningPanel'
import { dayLabel } from './date'
import './cockpit-panel.css'

const DONE_TASK = new Set(['done', 'canceled'])
const CLOSED_RISK = new Set(['mitigated', 'accepted', 'closed'])
const DONE_MILESTONE = new Set(['achieved', 'missed', 'canceled'])

interface CockpitPanelProps {
  projectId: string
  onClose: () => void
  onOpenCanvas: () => void
  // #95: rows in Needs attention navigate. onOpenItem is Layout's existing
  // notification handler, which switches project when the row belongs to another.
  onOpenItem?: (item: NotificationItem) => void
  onOpenApprovals?: () => void
  onOpenTasks?: () => void
  // #95: the KPI tiles counted things you then had to go find yourself.
  onOpenPlanning?: (tab: PlanningTabKey) => void
  agentic?: boolean
}

export default function CockpitPanel({
  projectId, onOpenCanvas, onOpenItem, onOpenApprovals, onOpenTasks, onOpenPlanning, agentic = true,
}: CockpitPanelProps) {
  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [risks, setRisks] = useState<Risk[]>([])
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [roadmap, setRoadmap] = useState<ProjectRoadmap | null>(null)
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [phaseCount, setPhaseCount] = useState(0)
  const [pending, setPending] = useState(0)
  const [blockers, setBlockers] = useState<Blocker[]>([])
  const [feed, setFeed] = useState<NotificationItem[]>([])

  const { loading, error, reload } = useView(`cockpit:${projectId}:${agentic}`, () => Promise.all([
    api.projects.get(projectId),
    api.phases.list(projectId),
    api.tasks.list(projectId),
    api.risks.list(projectId),
    api.milestones.list(projectId).catch(() => []),
    api.decisions.list(projectId).catch(() => []),
    agentic ? api.approvals.listPaged(projectId, 'pending').catch(() => ({ items: [], total: 0, hasMore: false })) : Promise.resolve({ items: [], total: 0, hasMore: false }),
    api.roadmap.get(projectId).catch(() => null),
    api.timeline.get(projectId, 6).catch(() => null),
    api.blockers.list(projectId).catch(() => []),
    // Normal projects do not surface agent-specific notification activity.
    agentic ? api.notifications.feed(null).catch(() => null) : Promise.resolve(null),
  ]), ([proj, phases, tks, rks, mils, decs, approvals, rm, tl, blks, nf]) => {
    setProject(proj)
    setPhaseCount(phases.length)
    setTasks(tks)
    setRisks(rks)
    setMilestones(mils)
    setDecisions(decs)
    // #154 review: the page length under-counts past the server cap.
    setPending(approvals.total)
    setRoadmap(rm)
    setEvents(tl?.events ?? [])
    setBlockers(blks)
    setFeed(nf?.items ?? [])
  })

  if (loading) return <PanelSkeleton label="Loading cockpit…" shape="cards" />
  if (error) {
    return (
      <div className="ab-state ab-state-error">
        <p style={{ margin: 0 }}>Could not load the cockpit. Make sure the backend is running on port 8000.</p>
        <button className="btn btn-outline btn-sm" type="button" onClick={() => void reload()}>Retry</button>
      </div>
    )
  }
  if (!project) return <div className="ab-state"><p style={{ margin: 0 }}>Project not found.</p></div>

  const openTasks = tasks.filter((t) => !DONE_TASK.has(t.status)).length
  const doneTasks = tasks.filter((t) => t.status === 'done').length
  const pctDone = Math.round((doneTasks / tasks.length) * 100)
  const openRisks = risks.filter((r) => !CLOSED_RISK.has(r.status)).length
  const openMilestones = milestones.filter((m) => !DONE_MILESTONE.has(m.status)).length

  // #95: each tile counts rows that live on a specific tab, so the count is a
  // way in. `go` is undefined when the parent wired no handler, and the tile
  // then renders as the plain div it always was rather than a dead button.
  const planning = (tab: PlanningTabKey) =>
    onOpenPlanning ? () => onOpenPlanning(tab) : undefined
  const kpis: Array<{ label: string; value: number; foot: string; go?: () => void }> = [
    { label: 'Phases', value: phaseCount, foot: 'in plan', go: planning('phases') },
    { label: 'Open tasks', value: openTasks, foot: `of ${tasks.length} total`, go: planning('tasks') },
    { label: 'Open risks', value: openRisks, foot: openRisks ? 'need attention' : 'clear', go: planning('risks') },
    { label: 'Milestones', value: openMilestones, foot: `of ${milestones.length} total`, go: planning('milestones') },
    { label: 'Decisions', value: decisions.length, foot: 'recorded', go: planning('decisions') },
    ...(agentic ? [{ label: 'Pending approvals', value: pending, foot: pending ? 'awaiting review' : 'queue clear', go: onOpenApprovals }] : []),
  ]

  const upcoming = milestones
    .filter((m) => m.target_date && !DONE_MILESTONE.has(m.status))
    .sort((a, b) => (a.target_date! < b.target_date! ? -1 : 1))
    .slice(0, 4)

  return (
    <section className="anim-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div className="ck-hero">
        <div className="ab-section-head" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minWidth: 0 }}>
            <h2 className="ck-hero-title">
              {project.title}
            </h2>
            <StatusBadge kind="project" value={project.status} />
          </div>
          <button className="btn btn-outline btn-sm" type="button" onClick={onOpenCanvas} title="Open this project's canvas">
            <Icon name="palette" /> Canvas
          </button>
        </div>

        {project.summary && (
          <p className="ck-hero-summary">{project.summary}</p>
        )}
        {tasks.length > 0 && (
          <div className="ck-hero-progress">
            <span className="ab-meter" role="progressbar" aria-label="Tasks done"
              aria-valuenow={pctDone} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${pctDone}%` }} />
            </span>
            <span className="ck-hero-count">{doneTasks} of {tasks.length} tasks done</span>
          </div>
        )}
      </div>

      <div className="ab-kpis stagger" style={{ marginBottom: 0 }}>
        {kpis.map((k) => {
          const body = (
            <>
              <div className="ab-kpi-label">{k.label}</div>
              <div className="ab-kpi-val">{k.value}</div>
              <div className="ab-kpi-foot">{k.foot}</div>
            </>
          )
          return k.go ? (
            <button
              type="button" key={k.label} onClick={k.go}
              className="ab-kpi ab-kpi-go anim-fade-in-up"
              aria-label={`${k.label}: ${k.value} — open`}
            >
              {body}
            </button>
          ) : (
            <div className="ab-kpi anim-fade-in-up" key={k.label}>{body}</div>
          )
        })}
      </div>

      <NeedsAttention
        input={{ projectId, tasks, milestones, blockers, pendingApprovals: pending, feed }}
        onOpenItem={onOpenItem ?? (() => {})}
        onOpenApprovals={onOpenApprovals ?? (() => {})}
        onOpenTasks={onOpenTasks ?? (() => {})}
      />

      <div className="ck-grid">
        <PhaseProgress roadmap={roadmap} />
        <UpcomingMilestones milestones={upcoming} />
        <RecentActivity events={events} />
      </div>

      {agentic && <GitSnapshotPanel projectId={projectId} />}
    </section>
  )
}

function WidgetCard({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <div className="card ck-widget">
      <div className="ck-widget-head">
        <Icon name={icon} />
        <span className="ck-widget-title">{title}</span>
      </div>
      {children}
    </div>
  )
}

function PhaseProgress({ roadmap }: { roadmap: ProjectRoadmap | null }) {
  const phases = roadmap?.phases ?? []
  return (
    <WidgetCard icon="columns" title="Phase progress">
      {phases.length === 0 ? (
        <p className="ck-empty">No phases yet.</p>
      ) : (
        <ul className="ck-list">
          {phases.slice(0, 6).map((p) => (
            <li key={p.id} className="ck-progress-row">
              <span className="ck-progress-name">{p.title}</span>
              <span className="ab-meter ck-meter" role="progressbar" aria-label={`${p.title} progress`}
                aria-valuenow={p.pct_done} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${p.pct_done}%` }} />
              </span>
              <span className="ck-progress-pct">{p.pct_done}%</span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

function UpcomingMilestones({ milestones }: { milestones: Milestone[] }) {
  return (
    <WidgetCard icon="calendar" title="Upcoming milestones">
      {milestones.length === 0 ? (
        <p className="ck-empty">No dated milestones.</p>
      ) : (
        <ul className="ck-list">
          {milestones.map((m) => (
            <li key={m.id} className="ck-milestone-row">
              <span className="ck-milestone-title">{m.title}</span>
              <span className="ck-milestone-date">{m.target_date}</span>
              <StatusBadge kind="milestone" value={m.status} />
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

function RecentActivity({ events }: { events: TimelineEvent[] }) {
  return (
    <WidgetCard icon="clock" title="Recent activity">
      {events.length === 0 ? (
        <p className="ck-empty">No activity yet.</p>
      ) : (
        <ul className="ck-list">
          {events.slice(0, 6).map((e) => (
            <li key={e.id} className="ck-activity-row">
              <span className="ck-activity-label">{e.label}</span>
              <span className="ck-activity-when">{dayLabel(e.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}
