export interface AdminNavLink {
  to: string
  label: string
  heading?: string
  icon: string
  description: string
  hint?: string
  children?: AdminNavLink[]
}

export interface AdminNavSection {
  title: string
  links: AdminNavLink[]
}

export interface AdminContextItem extends AdminNavLink {
  section: string
}

export interface AdminCommandItem extends AdminNavLink {
  group: string
  id: string
}

const dashboardContext: AdminContextItem = {
  to: '/admin',
  label: 'Dashboard',
  heading: 'Dashboard',
  icon: 'i-heroicons-squares-2x2',
  description: 'Operational overview, publishing activity and site health.',
  section: 'Overview',
}

const adminSections: AdminNavSection[] = [
  {
    title: 'Content',
    links: [
      {
        to: '/admin/content',
        label: 'Overview',
        heading: 'Content',
        icon: 'i-heroicons-squares-plus',
        description: 'Jump to homepage, guide, FAQ or updates editors.',
      },
      {
        to: '/admin/content/home',
        label: 'Home',
        heading: 'Homepage',
        icon: 'i-heroicons-home-modern',
        description: 'Landing page copy, features and hero messaging.',
      },
      {
        to: '/admin/content/guide',
        label: 'Guide',
        heading: 'Guide',
        icon: 'i-heroicons-book-open',
        description: 'Onboarding, install steps and walkthrough content.',
      },
      {
        to: '/admin/content/faq',
        label: 'FAQ',
        heading: 'FAQ',
        icon: 'i-heroicons-question-mark-circle',
        description: 'Support answers and recurring user questions.',
      },
      {
        to: '/admin/content/news',
        label: 'News',
        heading: 'News',
        icon: 'i-heroicons-newspaper',
        description: 'Public news articles, drafts and sources.',
      },
      {
        to: '/admin/content/changelog',
        label: 'Changelog',
        heading: 'Changelog',
        icon: 'i-heroicons-document-text',
        description: 'Release notes and public update history.',
      },
      {
        to: '/admin/content/pages',
        label: 'Pages',
        heading: 'Pages',
        icon: 'i-heroicons-document-duplicate',
        description: 'About, Legal notice and Privacy text.',
      },
    ],
  },
  {
    title: 'Data',
    links: [
      {
        to: '/admin/strings/profiles',
        label: 'Profiles',
        heading: 'Addon Profiles',
        icon: 'i-heroicons-cube',
        description: 'Addon import strings, sort order and visibility.',
      },
      {
        to: '/admin/strings/wowup',
        label: 'WowUp',
        heading: 'WowUp Strings',
        icon: 'i-heroicons-arrow-down-tray',
        description: 'Package strings for WowUp distribution.',
      },
      {
        to: '/admin/strings/layouts',
        label: 'Layouts',
        heading: 'Character Layouts',
        icon: 'i-heroicons-user-circle',
        description: 'Class and specialization layout imports.',
      },
      {
        to: '/admin/strings/community',
        label: 'Community',
        heading: 'Community presets',
        icon: 'i-heroicons-users',
        description: 'Review preset strings submitted by visitors.',
      },
      {
        to: '/admin/data/addons',
        label: 'Addons',
        heading: 'Addon Catalogue',
        icon: 'i-heroicons-puzzle-piece',
        description: 'Public addon list — synced from MagguuUI.toc, editable per row.',
      },
    ],
  },
  {
    title: 'System',
    links: [
      {
        to: '/admin/system/settings',
        label: 'Settings',
        heading: 'Settings',
        icon: 'i-heroicons-cog-6-tooth',
        description: 'Site-wide configuration, tracking and maintenance.',
        children: [
          { to: '/admin/system/settings?tab=general', label: 'General', icon: 'i-heroicons-cog-6-tooth', description: 'Site name, banner, maintenance.' },
          { to: '/admin/system/settings?tab=seo', label: 'SEO & Links', icon: 'i-heroicons-globe-alt', description: 'Meta tags, social links.' },
          { to: '/admin/system/settings?tab=security', label: 'Security', icon: 'i-heroicons-shield-check', description: 'Sessions, rate limits, tracking.' },
          { to: '/admin/system/settings?tab=ads', label: 'Ads', icon: 'i-heroicons-megaphone', description: 'AdSense configuration.' },
          { to: '/admin/system/settings?tab=data', label: 'Data & Backup', icon: 'i-heroicons-circle-stack', description: 'Retention, backup, reset.' },
        ],
      },
      {
        to: '/admin/system/stats',
        label: 'Analytics',
        heading: 'Analytics',
        icon: 'i-heroicons-chart-bar',
        description: 'Traffic, copies and API usage analytics.',
        children: [
          { to: '/admin/system/stats?tab=overview', label: 'Overview', icon: 'i-heroicons-chart-bar', description: 'Key metrics at a glance.' },
          { to: '/admin/system/stats?tab=visitors', label: 'Visitors', icon: 'i-heroicons-eye', description: 'Page views and visitor breakdown.' },
          { to: '/admin/system/stats?tab=copies', label: 'Copies', icon: 'i-heroicons-clipboard-document', description: 'Copy events and top strings.' },
          { to: '/admin/system/stats?tab=routes', label: 'Routes', icon: 'i-heroicons-map', description: 'Views per route and copied items.' },
          { to: '/admin/system/stats?tab=api', label: 'API', icon: 'i-heroicons-server', description: 'API endpoint usage.' },
          { to: '/admin/system/visitors', label: 'Visitor log', icon: 'i-heroicons-eye', description: 'Consented visits: sessions, paths, filters, CSV export.' },
          { to: '/admin/system/vitals', label: 'Web Vitals', icon: 'i-heroicons-bolt', description: 'Real-user LCP, INP, CLS and TTFB (p75).' },
        ],
      },
      {
        to: '/admin/system/users',
        label: 'Users',
        heading: 'Users',
        icon: 'i-heroicons-users',
        description: 'Accounts, passkeys, sessions and access controls.',
        children: [
          { to: '/admin/system/users?tab=accounts', label: 'Accounts', icon: 'i-heroicons-user-group', description: 'User accounts and roles.' },
          { to: '/admin/system/users?tab=sessions', label: 'Sessions', icon: 'i-heroicons-computer-desktop', description: 'Active login sessions.' },
          { to: '/admin/system/users?tab=attempts', label: 'Login attempts', icon: 'i-heroicons-shield-exclamation', description: 'Login attempts and flags.' },
        ],
      },
      {
        to: '/admin/system/github',
        label: 'GitHub',
        heading: 'GitHub Sync',
        icon: 'i-simple-icons-github',
        description: 'Repository sync, imports, exports and webhooks.',
      },
      {
        to: '/admin/system/fields',
        label: 'Fields',
        heading: 'Custom Fields',
        icon: 'i-heroicons-adjustments-horizontal',
        description: 'JSON metadata keys for string import/API payloads.',
      },
      {
        to: '/admin/system/activity',
        label: 'Activity',
        heading: 'Activity',
        icon: 'i-heroicons-clock',
        description: 'Audit trail of administrative activity.',
      },
      {
        to: '/admin/system/status',
        label: 'Status notices',
        heading: 'Status notices',
        icon: 'i-heroicons-signal',
        description: 'Maintenance and incident notices for the public status page.',
      },
      {
        to: '/admin/system/audit',
        label: 'Audit log',
        heading: 'Audit log',
        icon: 'i-heroicons-document-magnifying-glass',
        description: 'Before/after diffs of admin changes, with undo where it is safe.',
      },
    ],
  },
]

const contextItems: AdminContextItem[] = [
  dashboardContext,
  ...adminSections.flatMap(section =>
    section.links.map(link => ({
      ...link,
      section: section.title,
      heading: link.heading || link.label,
    })),
  ),
  // Sub-pages with a path of their own (visitor log, Web Vitals); the other children are tabs of their parent.
  ...adminSections.flatMap(section =>
    section.links.flatMap(link => link.children ?? []).filter(child => !child.to.includes('?')).map(child => ({
      ...child,
      section: section.title,
      heading: child.label,
    })),
  ),
]

const dockLinks: AdminNavLink[] = [
  dashboardContext,
  ...adminSections.map(section => section.links[0]).filter((link): link is AdminNavLink => Boolean(link)),
]

const commandActions: Omit<AdminCommandItem, 'id'>[] = [
  { group: 'Actions', to: '/admin/strings/profiles?action=create', label: 'New Addon Profile', icon: 'i-heroicons-plus', description: 'Create a new addon import string.' },
  { group: 'Actions', to: '/admin/content/changelog?action=create', label: 'New Update', icon: 'i-heroicons-plus', description: 'Document the latest release.' },
  { group: 'Actions', to: '/admin/strings/wowup?action=create', label: 'New WowUp String', icon: 'i-heroicons-plus', description: 'Add a new WowUp package string.' },
  { group: 'Actions', to: '/admin/strings/community?status=pending', label: 'Review community presets', icon: 'i-heroicons-inbox', description: 'Open the queue of visitor-submitted presets.' },
  { group: 'Actions', to: '/admin/system/status?action=create', label: 'New status notice', icon: 'i-heroicons-plus', description: 'Announce maintenance or an incident on the status page.' },
  { group: 'Actions', to: '/', label: 'Open public website', icon: 'i-heroicons-arrow-top-right-on-square', description: 'Leave the admin and view the public site.' },
]

export function isAdminPathActive(currentPath: string, targetPath: string, exact = false): boolean {
  // Content hub and dashboard are section roots — exact only, else every child lights them up.
  if (targetPath === '/admin' || targetPath === '/admin/content') return currentPath === targetPath
  if (exact) return currentPath === targetPath
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`)
}

export function useAdminNavigation() {
  const route = useRoute()

  const contentHubContext: AdminContextItem = {
    to: '/admin/content',
    label: 'Content',
    heading: 'Content',
    icon: 'i-heroicons-document-text',
    description: 'Public page editors for home, guide, FAQ and updates.',
    section: 'Content',
  }

  const currentContext = computed(() => {
    const path = route.path
    if (path === '/admin/content') return contentHubContext
    return contextItems.find(item => isAdminPathActive(path, item.to, item.to === '/admin')) || dashboardContext
  })

  // Pages come from the same section list as the sidebar (children = tabs/sub-pages);
  // actions are the "New ..." shortcuts. Theme/logout are added by the palette itself.
  const commandItems = computed<AdminCommandItem[]>(() => {
    const pages: Omit<AdminCommandItem, 'id'>[] = [
      { group: 'Overview', ...dashboardContext },
      ...adminSections.flatMap(section => section.links.flatMap(link => [
        { ...link, group: section.title },
        ...(link.children ?? []).map(child => ({
          ...child,
          label: `${link.label} › ${child.label}`,
          group: section.title,
        })),
      ])),
    ]
    return [...pages, ...commandActions].map(item => ({ ...item, id: `${item.group}:${item.to}` }))
  })

  return {
    sections: adminSections,
    contextItems,
    currentContext,
    dockLinks,
    commandItems,
  }
}
