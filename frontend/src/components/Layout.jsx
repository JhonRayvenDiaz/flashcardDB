import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu, Search, ChevronDown } from 'lucide-react';
import Sidebar from './Sidebar';
import { useAuth } from '../context/AuthContext';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/decks': 'My Decks',
  '/study': 'Study Flashcards',
  '/quiz': 'Quiz & Practice',
  '/statistics': 'My Progress',
  '/profile': 'My Profile',
  '/settings': 'Settings',
};

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const currentTitle = pageTitles[location.pathname] || (location.pathname.includes('/decks/') ? 'Flashcard workspace' : 'FlashLearn');
  const firstName = user?.fullName?.split(' ')[0] || 'Student';

  // Close the mobile drawer whenever the page changes (including the browser Back button)
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // While the drawer is open: Escape closes it, the page behind it does not scroll,
  // and it closes by itself if the screen becomes wide enough to show the sidebar.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const wideScreen = window.matchMedia('(min-width: 851px)');
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false);
    const onResize = (event) => event.matches && setMenuOpen(false);
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    wideScreen.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      wideScreen.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <div className="app-main">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={21} />
          </button>
          <div className="topbar-title">
            <span className="eyebrow">YOUR LEARNING SPACE</span>
            <strong>{currentTitle}</strong>
          </div>
          <div className="topbar-spacer" />
          <div className="topbar-search">
            <Search size={17} />
            <span>Learn something new today</span>
          </div>
          <div className="topbar-divider" />
          <div className="topbar-user">
            <div className="avatar avatar-small">{firstName.slice(0, 1).toUpperCase()}</div>
            <div className="topbar-user-copy">
              <strong>{user?.fullName || 'Student'}</strong>
              <span>Student account</span>
            </div>
            <ChevronDown size={16} className="muted-icon" />
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
        <footer className="app-footer">A little consistency goes a long way. <span>© 2026 FlashLearn</span></footer>
      </div>
    </div>
  );
}
