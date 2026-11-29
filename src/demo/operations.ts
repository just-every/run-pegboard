import { digest } from '../pegboard/decisions/revision'
import type { Definition } from '../pegboard/intake/forms'
import { addWorkingTime, defaultCalendar, readStamp, writeStamp } from '../pegboard/schedule/calendar'
import type { Snapshot } from '../pegboard/recurrence/recurrence'
import { intakeRequest, operationsId, projectId, task, workspaceId, type Sample } from './work'

export async function seedOperations(sample: Sample) {
  seedTime(sample)
  await seedIntake(sample)
  await seedRecurrence(sample)
}

function seedTime({ insert, at, ownerId, day }: Sample) {
  const sheetId = 'sheet_demo_launch'
  insert('peg_timesheets', {
    id: sheetId, operator_id: ownerId, workspace_id: workspaceId, start_date: day(-6), end_date: day(0), created_at: at,
  })
  for (const [id, work, date, seconds, notes] of [
    ['time_demo_scope', task.scope, day(-6), 5400, 'Reviewed the wholesale forecasts and confirmed quantities.'],
    ['time_demo_proof', task.proof, day(-1), 1800, 'Prepared the proof checklist and barcode sheet.'],
  ] as const) {
    insert('peg_time_entries', {
      id, sheet_id: sheetId, person_id: ownerId, task_id: work, project_id: projectId, work_date: date, seconds,
      source: 'manual', notes, operation_key: id, created_at: at,
    })
    insert('peg_time_history', { sheet_id: sheetId, actor_id: ownerId, at, action: 'entry_added', detail: JSON.stringify({ entryId: id }) })
  }
}

async function seedIntake({ insert, at, ownerId, ownerVersion }: Sample) {
  const formId = 'form_demo_packaging', submissionId = 'submission_demo_decaf'
  const calendar = defaultCalendar()
  const definition: Definition = {
    fields: [{ id: 'summary', label: 'Request summary', required: true }, { id: 'details', label: 'Details', required: true }],
    mapping: { title: 'summary', description: ['details'], ownerId, priority: 'normal' },
    hours: 8,
  }
  const opened = readStamp(new Date(at).toISOString(), calendar.zone)
  const deadline = Date.parse(writeStamp(addWorkingTime(opened, definition.hours * 3_600_000, calendar), calendar.zone))
  insert('peg_intake_forms', {
    id: formId, project_id: projectId, version: 1, name: 'Packaging change request', definition: JSON.stringify(definition),
    publisher_id: ownerId, publisher_version: ownerVersion, published_version: 1, published_calendar: JSON.stringify(calendar),
    created_by: ownerId, created_at: at,
  })
  insert('peg_intake_submissions', {
    id: submissionId, form_id: formId, form_version: 1, request_key: submissionId,
    fingerprint: await digest([1, intakeRequest, operationsId, null]), task_id: task.intake, source_actor: operationsId,
    submitted_at: at, deadline, calendar: JSON.stringify(calendar),
  })
  insert('peg_intake_sources', {
    submission_id: submissionId, title: intakeRequest.summary, description: `Details: ${intakeRequest.details}`, provenance: 'submitted_text',
  })
  insert('peg_history', {
    task_id: task.intake, project_id: projectId, at, actor_id: operationsId, kind: 'intake.submitted',
    detail: JSON.stringify({ formId, version: 1, deadline }),
  })
}

async function seedRecurrence({ insert, at, ownerId, day }: Sample) {
  const row: Snapshot['tasks'][number] = {
    id: 'tsk_demo_stock', workspace_id: workspaceId, title: 'Check wholesale stock counts',
    description: 'Compare open wholesale orders against the bags available for next week’s shipment.',
    kind: 'task', parent_id: null, status: 'todo', priority: 'normal', start_date: day(0), due_date: day(1),
    owner_id: ownerId, creator_id: ownerId, estimate_hours: 1, internal_only: 0, internal_notes: '',
    created_at: at, updated_at: at, completed_at: null, approval: false,
  }
  const { approval: _, ...record } = row
  insert('peg_tasks', record)
  insert('peg_history', {
    task_id: row.id, at, actor_id: ownerId, kind: 'created', detail: JSON.stringify({ kind: 'task', parentId: null }),
  })
  const templateId = 'template_demo_stock', start = day(7)
  const snapshot: Snapshot = {
    type: 'task', sourceId: row.id, project: null, tasks: [row], sections: [], homes: [], fields: [], values: [],
  }
  insert('peg_work_templates', {
    id: templateId, workspace_id: workspaceId, source_type: 'task', source_id: row.id, version: 1,
    snapshot: JSON.stringify(snapshot), created_by: ownerId, created_at: at,
  })
  insert('peg_recurrences', {
    id: 'recurrence_demo_stock', template_id: templateId, workspace_id: workspaceId, created_by: ownerId,
    config: JSON.stringify({ mode: 'calendar', unit: 'week', interval: 1, timezone: 'America/New_York', start, end: null, count: 6, exceptions: [] }),
    next_date: start, last_object_id: row.id, created_at: at,
    audience: JSON.stringify({ teamName: null, project: null, grants: [], revision: await digest(null), labels: [] }),
  })
}
