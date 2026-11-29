import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { definition as ruleDefinition } from '../pegboard/rules/definitions'
import { searchInput } from '../pegboard/search/content'
import { designerId, projectId, task, workspaceId, type Sample } from './work'

export async function seedReview(sample: Sample) {
  seedProjectDetails(sample)
  await seedProof(sample)
  await seedMeeting(sample)
}

function seedProjectDetails({ insert, at, ownerId }: Sample) {
  const fieldId = 'field_demo_edition', key = 'bag_edition'
  insert('peg_field_definitions', {
    id: fieldId, workspace_id: workspaceId, authority_project: projectId, key, label: 'Bag edition', type: 'text', visibility: 'everyone',
  })
  insert('peg_field_versions', {
    field_id: fieldId, version: 1, actor_id: ownerId, created_at: at,
    snapshot: JSON.stringify({ key, label: 'Bag edition', type: 'text', visibility: 'everyone', units: '', config: {} }),
  })
  insert('peg_project_fields', { project_id: projectId, key, field_id: fieldId })
  insert('peg_field_values', { task_id: task.proof, field_id: fieldId, value: JSON.stringify('250 g and 1 kg kraft') })

  const tagId = 'tag_demo_print'
  insert('peg_tags', { id: tagId, workspace_id: workspaceId, creator_id: ownerId, name: 'Print', visibility: 'project' })
  insert('peg_tag_projects', { tag_id: tagId, project_id: projectId })
  for (const taskId of [task.artwork, task.proof, task.handoff]) insert('peg_task_tags', { task_id: taskId, tag_id: tagId })
  insert('peg_saved_searches', {
    id: 'search_demo_print', workspace_id: workspaceId, owner_id: ownerId, name: 'Print work',
    filters: JSON.stringify(searchInput({ projectId, q: 'print' })), created_at: at,
  })
  insert('peg_local_rules', {
    id: 'localrule_demo_check', project_id: projectId, name: 'Check deadlines when work starts',
    definition: JSON.stringify(ruleDefinition({ trigger: 'status', status: 'doing', source: 'task_due', offset: 0, priority: 'high' })),
    created_at: at,
  })
}

async function seedProof({ insert, at }: Sample) {
  const document = await PDFDocument.create()
  const page = document.addPage([420, 300])
  const font = await document.embedFont(StandardFonts.Helvetica)
  page.drawText('Harbor Coffee', { x: 34, y: 244, size: 30, font })
  page.drawText('Retail bag print proof', { x: 35, y: 212, size: 17, font })
  page.drawRectangle({ x: 35, y: 125, width: 350, height: 62, color: rgb(0.1, 0.23, 0.38) })
  page.drawText('Deep blue on kraft stock', { x: 51, y: 151, size: 16, font, color: rgb(1, 1, 1) })
  page.drawText('250 g and 1 kg bags / Revision 1', { x: 35, y: 89, size: 13, font })
  page.drawText('Check ink color and both retail barcode sizes.', { x: 35, y: 57, size: 12, font })
  const bytes = await document.save()
  const digest = await sha256(new Uint8Array(bytes))
  const id = 'proof_demo_bag', versionId = 'version_demo_bag', attachmentId = 'attachment_demo_bag'
  const name = 'Retail bag color proof.pdf'
  insert('peg_attachments', {
    id: attachmentId, task_id: task.proof, project_id: projectId, name, content_type: 'application/pdf',
    size: bytes.byteLength, data: Array.from(bytes), created_by: designerId, created_at: at,
  })
  insert('peg_history', {
    task_id: task.proof, project_id: projectId, at, actor_id: designerId, kind: 'attachment.added', detail: JSON.stringify({ name }),
  })
  insert('peg_proofs', { id, task_id: task.proof, current_version: versionId, created_by: designerId, created_at: at })
  insert('peg_proof_versions', { id: versionId, proof_id: id, attachment_id: attachmentId, version: 1, digest, created_by: designerId, created_at: at })
}

async function seedMeeting({ insert, at, ownerId }: Sample) {
  const meetingId = 'meeting_demo_print'
  const segments = JSON.stringify([
    { at: '00:00:04.000', text: 'The printer can keep the current date if we approve the kraft swatch this week.' },
    { at: '00:00:31.000', text: 'Follow-up: Confirm how long the printer can hold the alternate slot.' },
  ])
  insert('peg_meetings', {
    id: meetingId, workspace_id: workspaceId, created_by: ownerId, service: 'zoom', source_id: 'sample-print-handoff',
    digest: await sha256(new TextEncoder().encode(segments)), segments, created_at: at,
  })
  insert('peg_meeting_proposals', {
    id: 'proposal_demo_slot', meeting_id: meetingId, segment_index: 1, title: 'Confirm how long the printer can hold the alternate slot', kind: 'followup',
  })
}

async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...hash].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
