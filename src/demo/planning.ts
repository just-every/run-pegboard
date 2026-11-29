import { defaultPolicy } from '../pegboard/portfolios/risk'
import { definition } from '../pegboard/reporting/definition'
import { initialConfig } from '../pegboard/views/config'
import { description, operationsId, projectId, task, workspaceId, type Sample } from './work'

export function seedPlanning({ insert, at, ownerId, day }: Sample) {
  const portfolioId = 'portfolio_demo_retail'
  insert('peg_portfolios', {
    id: portfolioId, workspace_id: workspaceId, name: 'Retail launches',
    description: 'Packaging, catalog assets and first shipments for Harbor Coffee retail products.',
    owner_id: ownerId, created_by: ownerId, created_at: at,
  })
  insert('peg_portfolio_projects', { portfolio_id: portfolioId, project_id: projectId, added_by: ownerId, added_at: at })
  insert('peg_portfolio_policies', {
    portfolio_id: portfolioId, version: 1, policy: JSON.stringify(defaultPolicy), changed_by: ownerId, changed_at: at,
  })
  insert('peg_status_updates', {
    id: 'status_demo_packaging', workspace_id: workspaceId, subject_type: 'project', subject_id: projectId,
    health: 'on_track', summary: 'The print artwork is ready. Next up is the color proof and confirmation of the printer’s production slot.',
    author_id: ownerId, published_at: at,
  })
  insert('peg_status_updates', {
    id: 'status_demo_retail', workspace_id: workspaceId, subject_type: 'portfolio', subject_id: portfolioId,
    health: 'on_track', summary: 'The first wholesale shipment is still scheduled. Keep the catalog shoot after the print handoff.',
    author_id: ownerId, published_at: at,
  })

  const goalId = 'goal_demo_launch'
  insert('peg_goals', {
    id: goalId, workspace_id: workspaceId, scope: 'company', owner_id: ownerId, created_by: ownerId,
    title: 'Get the new bags into retail stores', kind: 'objective', period_start: day(-9), period_end: day(12),
    mode: 'work', unit: '%', baseline: 0, target: 100, stale_after_seconds: 604800, visibility: 'default',
    created_at: at, updated_at: at,
  })
  for (const id of [task.artwork, task.proof, task.ship]) {
    insert('peg_goal_links', { goal_id: goalId, source_type: 'task', source_id: id, weight: 1 })
  }
  insert('peg_goal_checkins', {
    id: 'checkin_demo_launch', goal_id: goalId, actor_id: ownerId, at,
    note: 'Artwork is ready for proof. The first shipment is the completion milestone.', detail: '{}',
  })

  const baselineId = 'baseline_demo_plan'
  insert('peg_baselines', { id: baselineId, project_id: projectId, name: 'Original print schedule', created_by: ownerId, created_at: at })
  insert('peg_baseline_tasks', { baseline_id: baselineId, task_id: task.proof, start_date: day(-1), due_date: day(2) })
  insert('peg_baseline_tasks', { baseline_id: baselineId, task_id: task.ship, start_date: day(12), due_date: day(12) })
  insert('peg_brief_versions', {
    project_id: projectId, version: 1, actor_id: ownerId, created_at: at,
    text: 'Launch 250 g and 1 kg retail bags on kraft stock. Keep both existing retail SKUs and barcodes. Sign off the printer’s color proof, deliver the print files and supply new photos to wholesale before the first shipment.',
  })

  const phase = 'canvas_demo_print'
  insert('peg_canvas_nodes', { id: phase, project_id: projectId, title: 'Proof and print', kind: 'phase', position: 0 })
  insert('peg_canvas_nodes', {
    id: 'canvas_demo_proof', project_id: projectId, parent_id: phase, title: 'Approve the printer’s color proof', kind: 'task',
    task_id: task.proof, position: 0,
  })
  insert('peg_canvas_nodes', {
    id: 'canvas_demo_note', project_id: projectId, parent_id: phase, title: 'Check both barcode sizes under daylight', kind: 'note', position: 1,
  })
  insert('peg_delivery_records', {
    id: 'risk_demo_print', project_id: projectId, kind: 'risk', title: 'Printer slot may move',
    owner_id: operationsId, impact: 'A missed proof deadline could push the first shipment back by three days.',
    next_action: 'Ask the printer to hold the alternate slot until proof approval.', review_date: day(3), task_id: task.handoff,
    proposal: '{}', baseline: JSON.stringify({ scope: description, tasks: [], stamp: null }),
    status: 'pending', approver_id: ownerId, created_by: ownerId, created_at: at,
  })
  insert('peg_work_views', {
    id: 'view_demo_due_dates', project_id: projectId, owner_id: ownerId, name: 'Print handoff calendar',
    config: JSON.stringify({ ...initialConfig(), mode: 'calendar' }), shared: 1, created_at: at, updated_at: at,
  })
  insert('peg_report_dashboards', {
    id: 'report_demo_launch', workspace_id: workspaceId, owner_id: ownerId, name: 'Packaging launch pulse',
    definition: JSON.stringify(definition({
      projects: [projectId], start: day(-9), end: day(12), timezone: 'America/New_York',
      widgets: [{ kind: 'donut', measure: 'count' }, { kind: 'single-number', measure: 'requests' }, { kind: 'table', measure: 'pending-approvals' }],
    })),
    created_at: at,
  })
}
