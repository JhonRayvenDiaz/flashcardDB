import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Decks from './pages/Decks';
import StudyLibrary from './pages/StudyLibrary';
import DeckDetail from './pages/DeckDetail';
import Study from './pages/Study';
import Statistics from './pages/Statistics';
import Profile from './pages/Profile';
import Quiz from './pages/Quiz';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/decks" element={<Decks />} />
          <Route path="/study" element={<StudyLibrary />} />
          <Route path="/decks/:deckId" element={<DeckDetail />} />
          <Route path="/decks/:deckId/study" element={<Study />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
