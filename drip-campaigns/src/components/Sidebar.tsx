import { useState } from 'react';
import { Icon, Chevron } from './icons';
import { HYPERFACE_LOGO } from './logo';
import './sidebar.css';

// Ported from journeysnudgesemi/emi-conversions-prototype.html's NAV
// array + renderNav(). The real prototype has no URL-based routing at
// all (it's all in-page JS state, switchPage()) — this app's sidebar
// needs real deep links, so the prototype itself was given a small
// ?page=<name> deep-link entry point (see initDeepLink() there) that
// jumps straight to a specific nav page on load. Every item below that
// carries a real `page` key in the original NAV links to
// `/?page=<page>`; items with no `page` in the real NAV (Home, Issuers,
// Atlas Console, etc.) are inert there too — not a gap specific to this
// build, matched here on purpose rather than inventing a link.
type NavItem = { type: 'item'; icon: string; label: string; page?: string; tag?: string; ext?: boolean };
type NavSubItem = { label: string; page?: string; tag?: string; ext?: boolean; emi?: boolean };
type NavSubmenu = { type: 'submenu'; icon: string; label: string; open?: boolean; children: NavSubItem[] };
type NavHeading = { type: 'heading'; label: string };
type NavEntry = NavItem | NavSubmenu | NavHeading;

const NAV: NavEntry[] = [
  { type: 'item', icon: 'home', label: 'Home' },
  { type: 'item', icon: 'building', label: 'Issuers' },
  { type: 'item', icon: 'users', label: 'Clients' },
  { type: 'heading', label: 'Insights Center' },
  { type: 'submenu', icon: 'chart', label: 'Analytics', open: true, children: [{ label: 'OnboardIQ Analytics' }, { label: 'Offer Analytics' }] },
  { type: 'item', icon: 'search', label: 'HyperQuery' },
  { type: 'heading', label: 'Product Setup' },
  { type: 'submenu', icon: 'sliders', label: 'Program Management', children: [{ label: 'Programs' }, { label: 'Themes' }, { label: 'Playground' }] },
  { type: 'submenu', icon: 'wrench', label: 'Program Tools', children: [{ label: 'Authorization Rule' }, { label: 'Program Simulator' }, { label: 'Transaction Enrichment' }] },
  { type: 'item', icon: 'compass', label: 'OnboardIQ Journeys' },
  { type: 'heading', label: 'Portfolio-growth' },
  { type: 'submenu', icon: 'gift', label: 'Offers', children: [{ label: 'Manage Offers' }, { label: 'Offer plans' }, { label: 'Voucher Inventory' }, { label: 'Spend Analytics' }, { label: 'Offer Trigger Events', page: 'cev-list' }, { label: 'Transaction Variables', page: 'cvar-list' }, { label: 'Aggregate Definitions' }, { label: 'Lists' }] },
  { type: 'submenu', icon: 'workflow', label: 'Journeys', children: [{ label: 'Batch Creation', page: 'jb-list' }, { label: 'A/B Experimentation', page: 'ab-list' }] },
  {
    type: 'submenu',
    icon: 'message',
    label: 'Communication Hub',
    open: true,
    children: [
      { label: 'Nudges', page: 'nudges-list' },
      { label: 'Drip Campaigns', tag: 'NEW', ext: true },
      { label: 'Comms. Templates', page: 'comms-list' },
      { label: 'DNC', page: 'dnc' },
      { label: 'Nudge Event Definition', page: 'nev-list', tag: 'NEW' },
    ],
  },
  { type: 'heading', label: 'EMI Management' },
  { type: 'submenu', icon: 'chart', label: 'Analytics', children: [{ label: 'EMI Analytics', page: 'analytics', emi: true }, { label: 'Reports', page: 'reports-emi', emi: true }] },
  { type: 'submenu', icon: 'sliders', label: 'Setup', children: [{ label: 'EMI Plans', page: 'plans-list', emi: true }, { label: 'EMI Rules', page: 'rules-emi', emi: true }, { label: 'Web App', tag: 'SOON' }] },
  { type: 'submenu', icon: 'workflow', label: 'Campaigns', children: [{ label: 'Cohorts', page: 'jb-list', emi: true }, { label: 'Incentives', page: 'incentives-list', emi: true }, { label: 'Nudges', page: 'enudges-list', emi: true }] },
  { type: 'submenu', icon: 'ops', label: 'Operations', children: [{ label: 'EMI Bookings', page: 'emi', emi: true }, { label: 'Exceptions', page: 'emi-exceptions', emi: true }, { label: 'Reconciliation', page: 'emi-recon', emi: true }] },
  { type: 'heading', label: 'Operations' },
  { type: 'submenu', icon: 'idcard', label: 'OnboardIQ', children: [{ label: 'Applications' }, { label: 'Operations' }] },
  { type: 'item', icon: 'file', label: 'Reports' },
  { type: 'item', icon: 'user', label: 'Customers' },
  { type: 'item', icon: 'wallet', label: 'Budgeting' },
  { type: 'item', icon: 'repeat', label: 'Transactions' },
  { type: 'item', icon: 'award', label: 'Manual Reward Posting' },
  { type: 'item', icon: 'external', label: 'Atlas Console', ext: true },
  { type: 'heading', label: 'Support Tools' },
  { type: 'item', icon: 'tag', label: 'Smart Tag' },
  { type: 'item', icon: 'database', label: 'Query Templates' },
  { type: 'item', icon: 'landmark', label: 'Funding Account' },
];

function goTo(page?: string, emi?: boolean) {
  if (!page) return;
  window.location.href = `/?page=${page}${emi ? '&section=emi' : ''}`;
}

// Submenus open by default, matching the real NAV's own `open:true`
// defaults (Analytics) plus Communication Hub — which in the real app
// only opens when its currentPage matches one of its children
// (hasActiveChild), but here that's always true, since this whole app
// *is* the Drip Campaigns page.
const DEFAULT_OPEN = NAV.flatMap((n, i) => (n.type === 'submenu' && (n.open || n.label === 'Communication Hub') ? [i] : []));

export function Sidebar() {
  const [openSubmenus, setOpenSubmenus] = useState<Set<number>>(new Set(DEFAULT_OPEN));

  function toggleSub(key: number) {
    setOpenSubmenus((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div id="sidebar">
      <div className="sb-header">
        <img className="sb-logo" src={HYPERFACE_LOGO} alt="Hyperface" />
      </div>
      <div className="sb-nav">
        {NAV.map((n, i) => {
          if (n.type === 'heading') return <div className="sb-heading" key={i}>{n.label}</div>;
          if (n.type === 'item') {
            return (
              <div className="sb-item" key={i} onClick={() => goTo(n.page)} style={{ cursor: n.page ? 'pointer' : 'default' }}>
                <span className="sb-icon"><Icon name={n.icon} /></span>
                {n.label}
                {n.tag && <span className="sb-new-tag">{n.tag}</span>}
                {n.ext && <span className="sb-ext"><Icon name="external" /></span>}
              </div>
            );
          }
          const isOpen = openSubmenus.has(i);
          return (
            <div key={i}>
              <div className={`sb-item ${isOpen ? 'open' : ''}`} onClick={() => toggleSub(i)}>
                <span className="sb-icon"><Icon name={n.icon} /></span>
                {n.label}
                <span className="sb-chev"><Chevron /></span>
              </div>
              <div className={`sb-sub ${isOpen ? 'open' : ''}`}>
                {n.children.map((c, j) => {
                  const isDrip = c.label === 'Drip Campaigns';
                  return (
                    <div
                      key={j}
                      className={`sb-sub-item ${isDrip ? 'active' : ''}`}
                      onClick={isDrip ? undefined : () => goTo(c.page, c.emi)}
                      style={{ cursor: isDrip ? 'default' : c.page ? 'pointer' : 'default' }}
                    >
                      {c.label}
                      {c.tag && <span className="sb-new-tag">{c.tag}</span>}
                      {c.ext && <span className="sb-ext"><Icon name="external" /></span>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
