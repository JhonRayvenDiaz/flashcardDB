import { useNavigate } from 'react-router-dom';
import { UserRound, Settings2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Used by the sidebar AND the top-right account menu, so both always point to the same pages
export const accountLinks = [
  { to: '/profile', label: 'My Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', icon: Settings2 },
];

// The one logout implementation: clear the session, then go to the login page
export function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return () => {
    logout();
    navigate('/login', { replace: true });
  };
}
