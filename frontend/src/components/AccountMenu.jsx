import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut } from 'lucide-react';
import { accountLinks, useLogout } from './accountNav';

export default function AccountMenu({ name, initial }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const location = useLocation();
  const logoutUser = useLogout();

  const close = () => setOpen(false);

  // Close whenever the page changes (menu links, the sidebar, or the browser Back button)
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Only while the menu is open: a click outside or the Escape key closes it.
  // The listeners are removed as soon as it closes or the component unmounts.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleLogout = () => {
    setOpen(false);
    logoutUser();
  };

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className={`account-menu-trigger${open ? ' is-open' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="avatar avatar-small">{initial}</span>
        <span className="topbar-user-copy">
          <strong>{name}</strong>
          <span>Student account</span>
        </span>
        <ChevronDown size={16} className="account-menu-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="account-menu-panel">
          {accountLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `account-menu-item${isActive ? ' active' : ''}`}
              onClick={close}
            >
              <Icon size={17} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
          <div className="account-menu-separator" />
          <button type="button" className="account-menu-item account-menu-logout" onClick={handleLogout}>
            <LogOut size={17} strokeWidth={1.9} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );
}
