import type { ProjectListing } from '../../workspace/projects'
import type { TeamListing } from '../../workspace/teams'
import type { board } from '../../tasks/board'
import { initials, type Viewer } from '../../../ui/viewer'
import { Arrow, Tick } from '../../../ui/icons'
import { Flap } from '../../../ui/flap'
import { WorkspaceBar } from '../navigation'
import { Area, Card, Field, Form, Pick, Submit, levelLabel } from '../shell'

type Board = Awaited<ReturnType<typeof board>>
type Task = Board['columns'][number]['tasks'][number]
type Props = {
  viewer: Viewer
  projects: ProjectListing[]
  preview: Board | null
  teams: TeamListing[]
  canCreate: boolean
  workspace: string
}

const visibilityLabel = (value: ProjectListing['visibility']) =>
  value === 'private' ? 'Private to members' : value === 'team' ? 'Team only' : 'Shared with workspace'

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

function TaskLink({ task }: { task: Task }) {
  return <a className="card task-link" href={`/app/tasks/${task.id}`}>
    <span className="ticket">
      {task.ref}
      {task.kind === 'milestone' && <b>Milestone</b>}
      {task.status === 'done' && <span className="finished"><Tick /> Done</span>}
    </span>
    <strong>{task.title}</strong>
    {task.subtasks && <small>{task.subtasks.done} of {task.subtasks.total} subtasks done</small>}
    <span className="assignment">
      <span className="avatar" aria-hidden="true">{initials(task.owner)}</span>{task.owner}
      {task.dueDate && <time dateTime={task.dueDate}>Due {date.format(new Date(task.dueDate))}</time>}
    </span>
  </a>
}

function ProjectPreview({ data }: { data: Board }) {
  const { project, columns, counts } = data
  const path = `/app/projects/${project.id}`
  const topLevel = columns.reduce((total, column) => total + column.tasks.length, 0)
  return <section aria-labelledby="preview-title" id="preview">
    <div className="card panel project-summary">
      <span className="peg" aria-hidden="true" />
      <div>
        <h2 id="preview-title"><a href={path}>{project.name}</a></h2>
        <p className="muted">{levelLabel(data.level)} · {visibilityLabel(project.visibility)} · Owner {project.owner.name}</p>
        {project.description && <p>{project.description}</p>}
      </div>
      <div className="completion">
        <strong>{counts.tasks ? `${counts.done} of ${counts.tasks} done` : 'No visible tasks'}</strong>
        {counts.tasks > topLevel && <small>Includes subtasks</small>}
        {counts.tasks > 0 && <progress aria-label="Tasks and subtasks completed" value={counts.done} max={counts.tasks} />}
        {project.dueDate && <time dateTime={project.dueDate}>Due {date.format(new Date(project.dueDate))}</time>}
      </div>
      <nav className="project-views" aria-label="Project views">
        <a href={path}>Open project <Arrow /></a>
        <a href={`${path}?view=list`}>List</a>
        <a href={`${path}/timeline`}>Timeline</a>
        <a href={`${path}/calendar`}>Calendar</a>
        {data.capabilities.includes('edit') && <a href={`${path}#add-task`}>+ Add a task</a>}
      </nav>
    </div>
    {columns.length > 1 && <nav className="section-jumps" aria-label="Jump to section">
      {columns.map(({ section }, index) => <a key={index} href={`#lane-${index}`}>{section?.name ?? 'No section'}</a>)}
    </nav>}
    <div className="lanes">
      {columns.map(({ section, tasks }, index) => <section id={`lane-${index}`} className="lane" key={section?.id ?? 'unplaced'}>
        <h3 data-status={section?.mapsTo}>{section?.name ?? 'No section'} <span>{tasks.length}</span></h3>
        {tasks.slice(0, 4).map(task => <TaskLink key={task.id} task={task} />)}
        {!tasks.length && <p>No tasks in this section</p>}
        {tasks.length > 4 && <a className="more-tasks" href={path}>View all {tasks.length} in project <Arrow /></a>}
      </section>)}
      {!columns.length && <p>No sections yet. <a href={path}>Open project</a></p>}
    </div>
  </section>
}

export function ProjectsPage({ viewer, projects, preview, teams, canCreate, workspace }: Props) {
  const others = projects.filter(project => project.id !== preview?.project.id)
  return <>
    <WorkspaceBar viewer={viewer} current="/app/projects" />
    <main className="project-hub" id="main">
      <header className="hub-title">
        <h1>Projects</h1><Flap text={`${projects.length} OPEN`} tone="quiet" />
        {others.length > 0 && <a href="#other-projects">Switch project</a>}
        {canCreate && <div>
          <a href="/app/templates">New project from a template</a>
          <a className="button quiet" href="#new-project">+ New project</a>
        </div>}
      </header>
      {preview ? <ProjectPreview data={preview} /> : <Card title="Your projects">
        <p>You have no projects yet. Projects you create or are given access to will appear here.</p>
      </Card>}
      {others.length > 0 && <Card title="Other projects" id="other-projects">
        <ul className="rows">{others.map(project => <li key={project.id}>
          <span className="grow"><a href={`/app/projects/${project.id}`}>{project.name}</a>
            {project.description && <><br /><small>{project.description}</small></>}</span>
          <small>{levelLabel(project.level)} · {visibilityLabel(project.visibility)}</small>
          <a href={`/app/projects?project=${project.id}#preview`} aria-label={`Preview board for ${project.name}`}>Preview board</a>
        </li>)}</ul>
      </Card>}
      {canCreate && <Card title="Start a project" id="new-project">
        <Form action="/api/v1/projects" next="/app/projects" label="Start a project">
          <input type="hidden" name="workspaceId" value={workspace} />
          <Field label="Project name" name="name" required />
          <details>
            <summary>Description and sharing</summary>
            <div className="stack">
              <Area label="Description" name="description" />
              <Pick label="Share with" name="visibility" value="private" options={[{ value: 'private', label: 'Private to members' }, { value: 'team', label: 'Team only' }, { value: 'workspace', label: 'Shared with workspace' }]} />
              <Pick label="Team (for Team only)" name="teamId" blank="No team" options={teams.filter(team => team.member).map(team => ({ value: team.id, label: team.name }))} />
              <Pick label="Default level for the team or workspace" name="teamLevel" value="viewer" options={[{ value: 'viewer', label: 'Viewer' }, { value: 'commenter', label: 'Commenter' }, { value: 'editor', label: 'Editor' }]} />
            </div>
          </details>
          <Submit>Create project</Submit>
        </Form>
      </Card>}
    </main>
  </>
}
