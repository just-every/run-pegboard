import type { Param } from '../pegboard/db'
import { defaultWorkspaceId } from '../pegboard/workspace/people'

export interface Sample {
  insert(table: string, row: Record<string, Param | number[]>, onConflict?: string): void
  update(sql: string, ...values: Param[]): void
  at: number
  ownerId: string
  ownerVersion: number
  day(offset: number): string
}

export const workspaceId = defaultWorkspaceId
export const projectId = 'prj_demo_packaging'
export const teamId = 'team_demo_launch'
export const designerId = 'operator_demo_joelle'
export const operationsId = 'operator_demo_felix'
export const description = 'Harbor Coffee is launching new retail bags. The team is taking the artwork from final proof to the first shipment.'
export const intakeRequest = {
  summary: 'Add a decaf label to the launch pack',
  details: 'Sales needs a decaf version for the first wholesale order. Confirm the barcode before adding it to the print run.',
}
export const task = {
  scope: 'tsk_demo_scope',
  artwork: 'tsk_demo_artwork',
  proof: 'tsk_demo_proof',
  handoff: 'tsk_demo_handoff',
  ship: 'tsk_demo_ship',
  photos: 'tsk_demo_photos',
  intake: 'tsk_demo_intake',
  checklist: 'tsk_demo_checklist',
}

export function seedWork({ insert, update, at, ownerId, day }: Sample) {
  insert('peg_workspaces', { id: workspaceId, name: 'Harbor Coffee', created_at: at }, 'ON CONFLICT(id) DO NOTHING')
  update('UPDATE peg_workspaces SET name=? WHERE id=?', 'Harbor Coffee', workspaceId)
  const people = [
    { id: designerId, name: 'Joelle Marsh', email: 'joelle@harbor-coffee.example' },
    { id: operationsId, name: 'Felix Yoon', email: 'felix@harbor-coffee.example' },
  ]
  for (const person of people) {
    insert('oa_operators', { id: person.id, display_name: person.name, email: person.email, role: 'member', status: 'active', created_at: at })
    insert('peg_workspace_members', { workspace_id: workspaceId, operator_id: person.id, role: 'member', created_by: ownerId, created_at: at })
  }
  insert('peg_teams', {
    id: teamId, workspace_id: workspaceId, name: 'Packaging and launch', description: 'Design and operations for Harbor Coffee retail launches.',
    privacy: 'private', default_level: 'editor', created_by: ownerId, created_at: at,
  })
  for (const id of [ownerId, designerId, operationsId]) {
    insert('peg_grants', {
      id: `grant_demo_${id}`, workspace_id: workspaceId, object_type: 'team', object_id: teamId,
      grantee_type: 'person', grantee_id: id, level: id === ownerId ? 'admin' : 'editor',
      source: 'direct', created_by: ownerId, created_at: at,
    })
  }
  insert('peg_projects', {
    id: projectId, workspace_id: workspaceId, name: 'Retail packaging launch', description, owner_id: ownerId, team_id: teamId,
    visibility: 'team', team_level: 'editor', start_date: day(-9), due_date: day(12), prefix: 'PACK', created_by: ownerId, created_at: at,
  })
  insert('peg_audit', {
    workspace_id: workspaceId, at, actor_id: ownerId, action: 'project.created',
    target_type: 'project', target_id: projectId, detail: JSON.stringify({ visibility: 'team', teamId }),
  })
  update('UPDATE peg_epoch SET value=value+1 WHERE id=1')

  const sections = [
    { id: 'sec_demo_todo', name: 'To do', maps_to: 'todo' },
    { id: 'sec_demo_doing', name: 'Doing', maps_to: 'doing' },
    { id: 'sec_demo_done', name: 'Done', maps_to: 'done' },
  ]
  sections.forEach((section, position) => insert('peg_sections', { ...section, project_id: projectId, position }))
  const tasks = [
    { id: task.scope, title: 'Confirm bag sizes and print quantities', owner: ownerId, status: 'done', start: -9, due: -6, estimate: 3,
      detail: 'Order 1,200 bags in the 250 g size and 400 bags in the 1 kg size for the first retail shipment.' },
    { id: task.artwork, title: 'Prepare print-ready bag artwork', owner: designerId, status: 'done', start: -5, due: -1, estimate: 8,
      detail: 'Supply the dieline, spot colors and barcode placement in separate layers.' },
    { id: task.proof, title: 'Approve the printer’s color proof', owner: ownerId, status: 'doing', start: 0, due: 3, estimate: 2, kind: 'approval',
      detail: 'Check the deep blue ink on kraft stock under daylight and scan both barcodes before approving.' },
    { id: task.handoff, title: 'Confirm print slot and send production files', owner: operationsId, status: 'todo', start: 4, due: 6, estimate: 4,
      detail: 'Confirm the printer’s production slot after proof approval. Record the agreed collection window.' },
    { id: task.photos, title: 'Shoot new bags for the wholesale catalog', owner: designerId, status: 'todo', start: 7, due: 9, estimate: 6,
      detail: 'Capture the front, back and both sizes together for the wholesale team.' },
    { id: task.ship, title: 'First retail shipment', owner: operationsId, status: 'todo', start: 12, due: 12, estimate: 0, kind: 'milestone',
      detail: 'Release the first batch after the printed bags pass the receiving check.' },
    { id: task.intake, title: intakeRequest.summary, owner: ownerId, status: 'todo', start: 1, due: 4, estimate: 2,
      detail: `Details: ${intakeRequest.details}` },
    { id: task.checklist, title: 'Scan and verify the two barcodes', owner: ownerId, status: 'todo', start: 0, due: 2, estimate: 1, parent: task.proof,
      detail: 'Compare each scan against the retail SKU sheet.' },
  ] as const
  const ref = 'PACK'
  insert('peg_ref_prefixes', { prefix: ref, project_id: projectId, next_number: tasks.length + 1 })
  tasks.forEach((item, index) => {
    const parent = 'parent' in item ? item.parent : null
    const kind = 'kind' in item ? item.kind : parent ? 'subtask' : 'task'
    // Let the dependency trigger deliver a real readiness notice when artwork completes.
    const status = item.id === task.artwork ? 'doing' : item.status
    const creator = item.id === task.intake ? operationsId : ownerId
    insert('peg_tasks', {
      id: item.id, workspace_id: workspaceId, title: item.title, description: item.detail, kind: kind === 'approval' ? 'task' : kind,
      parent_id: parent, status, priority: kind === 'approval' ? 'high' : 'normal', start_date: day(item.start),
      due_date: day(item.due), owner_id: item.owner, creator_id: creator, estimate_hours: item.estimate,
      created_at: at, updated_at: at, completed_at: status === 'done' ? at : null,
    })
    if (!parent) insert('peg_task_projects', {
      task_id: item.id, project_id: projectId, section_id: `sec_demo_${item.status}`, position: index + 1, added_by: creator, added_at: at,
    })
    if (kind === 'approval') insert('peg_approval_tasks', { task_id: item.id, created_by: creator, created_at: at })
    insert('peg_task_refs', { ref: `${ref}-${index + 1}`, task_id: item.id, created_at: at })
    insert('peg_history', { task_id: item.id, at, actor_id: creator, kind: 'created', detail: JSON.stringify({ kind, parentId: parent }) })
  })
  for (const [index, [predecessor, successor]] of [[task.scope, task.artwork], [task.artwork, task.proof], [task.proof, task.handoff], [task.handoff, task.photos], [task.photos, task.ship]].entries()) {
    insert('peg_dependencies', {
      id: `dep_demo_${index}`, workspace_id: workspaceId, predecessor_id: predecessor, successor_id: successor,
      type: 'fs', created_by: ownerId, created_at: at,
    })
  }
  update("UPDATE peg_tasks SET status='done',completed_at=? WHERE id=?", at, task.artwork)
  insert('peg_history', {
    task_id: task.artwork, at, actor_id: designerId, kind: 'status.changed', detail: JSON.stringify({ status: { from: 'doing', to: 'done' } }),
  })
  insert('peg_comments', {
    id: 'comment_demo_proof', task_id: task.proof, project_id: projectId, author_id: designerId,
    body: 'The printer adjusted the blue ink for kraft stock. The new swatch and both barcode samples are ready to check.', created_at: at,
  })
}
