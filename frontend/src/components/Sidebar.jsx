import { NavLink, useNavigate } from 'react-router-dom';
import {
  Zap, LayoutDashboard, Layers3, BookOpenCheck, ClipboardList,
  ChartNoAxesCombined, UserRound, Settings2, LogOut, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const workspaceLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/decks', label: 'My Decks', icon: Layers3 },
  { to: '/study', label: 'Study Flashcards', icon: BookOpenCheck },
  { to: '/quiz', label: 'Quiz & Practice', icon: ClipboardList },
  { to: '/statistics', label: 'My Progress', icon: ChartNoAxesCombined },
];

const accountLinks = [
  { to: '/profile', label: 'My Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', icon: Settings2 },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.fullName?.split(' ')[0] || 'Student';

  const linkClass = ({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
    onClose?.();
  };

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

      <div className="sidebar-section-label account-label">ACCOUNT</div>
      <nav className="sidebar-nav" aria-label="Account navigation">
        {accountLinks.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={onClose} className={linkClass}>
            <Icon size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button className="sidebar-link sidebar-logout" onClick={handleLogout}>
          <LogOut size={19} strokeWidth={1.9} />
          <span>Logout</span>
        </button>
      </nav>

      <div className="sidebar-reminder">
        <div className="reminder-icon"><Zap size={17} fill="currentColor" /></div>
        <strong>Small steps, big progress.</strong>
        <p>A few minutes of review today can make a difference tomorrow.</p>
      </div>

      <div className="sidebar-profile">
        <div className="avatar">{firstName.slice(0, 1).toUpperCase()}</div>
        <div className="sidebar-profile-copy">
          <strong>{user?.fullName || 'Student'}</strong>
          <span>{user?.email || 'FlashLearn member'}</span>
        </div>
      </div>
    </aside>
  );
}
