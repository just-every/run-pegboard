import branding from '../../branding.json'
import type { Tab } from '../../ui/bar'
import { homeTabs } from '../../ui/home'
import { initials, roleLabel, type Viewer } from '../../ui/viewer'

const daily = ['/app', '/app/projects', '/app/my-tasks', '/app/search', '/app/inbox']
const planning = ['/app/portfolios', '/app/goals', '/app/workload', '/app/reports', '/app/recurrences']

/** Keep the role-filtered destination list in homeTabs as the single source of links. */
export function WorkspaceBar({ viewer, current, crumbs = [] }: { viewer: Viewer; current: string; crumbs?: Tab[] }) {
  const tabs = homeTabs(viewer, current)
  const more = tabs.filter(tab => !daily.includes(tab.href))
  const link = (tab: Tab) => <a key={tab.href} href={tab.href} aria-current={tab.current ? 'page' : undefined}>{tab.label}</a>
  return <>
    <link rel="stylesheet" href="/look/workspace.css" />
    <header className="bar workspace-bar">
      <a className="lockup" href="/app"><img src="/brand/mark.svg" alt="" width={44} height={44} /><span data-rer-name>{branding.name}</span></a>
      {crumbs.length > 0 && <nav className="crumbs" aria-label="Breadcrumb"><ol>{crumbs.map(crumb => <li key={crumb.href}>{link(crumb)}</li>)}</ol></nav>}
      <nav className="daily" aria-label="Views">
        {tabs.filter(tab => daily.includes(tab.href)).map(link)}
        <button type="button" popoverTarget="workspace-links" className={more.some(tab => tab.current) ? 'selected' : undefined}>More</button>
        <div popover="auto" id="workspace-links">
          <section><h2>Planning</h2>{more.filter(tab => planning.includes(tab.href)).map(link)}</section>
          <section><h2>Workspace</h2>{more.filter(tab => !planning.includes(tab.href)).map(link)}</section>
        </div>
      </nav>
      <p className="person"><span className="avatar" aria-hidden="true">{initials(viewer.displayName)}</span><span className="person-text"><b>{viewer.displayName}</b><small>{roleLabel(viewer.role)}</small></span></p>
    </header>
  </>
}
