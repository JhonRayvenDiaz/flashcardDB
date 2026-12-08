import { NavLink } from 'react-router-dom';
import {
  Zap, LayoutDashboard, Layers3, BookOpenCheck, ClipboardList,
  ChartNoAxesCombined, X,
} from 'lucide-react';

const workspaceLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/decks', label: 'My Decks', icon: Layers3 },
  { to: '/study', label: 'Study Flashcards', icon: BookOpenCheck },
  { to: '/quiz', label: 'Quiz & Practice', icon: ClipboardList },
  { to: '/statistics', label: 'My Progress', icon: ChartNoAxesCombined },
];

export default function Sidebar({ open, onClose }) {
  const linkClass = ({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`;

  return (
    <aside className={`sidebar${open ? ' sidebar-open' : ''}`}>
      <div className="sidebar-brand-row">
        <div className="brand-mark"><Zap size={19} fill="currentColor" /></div>
        <span className="brand-name">Flash<span>Learn</span></span>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={20} /></button>
      </div>

      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {workspaceLinks.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            onClick={onClose}
            className={linkClass}
          >
            <Icon size={19} strokeWidth={1.9} />
            <span>{label}</span>
            {label === 'Quiz & Practice' && <span className="nav-new-dot" aria-label="New feature" />}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
