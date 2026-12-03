import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers3, BookOpen, CheckCircle2, RotateCcw, Plus, Play, ClipboardList,
  ArrowUpRight, ArrowRight, Sparkles, Target, Clock3,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell,
} from 'recharts';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

const shortDate = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    Promise.all([api.get('/dashboard'), api.get('/stats', { params: { tz: timeZone } })])
      .then(([dashboardResponse, statsResponse]) => {
        if (!active) return;
        setDashboard(dashboardResponse.data);
        setStats(statsResponse.data);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const activity = useMemo(() => (stats?.activity || []).slice(-7).map((item) => ({
    day: new Date(`${item.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' }),
    studied: item.known + item.needsReview,
    known: item.known,
  })), [stats]);

  const progressSlices = useMemo(() => stats ? [
    { name: 'Known', value: stats.known, color: '#7c5cfc' },
    { name: 'Need review', value: stats.needsReview, color: '#f4b95c' },
    { name: 'Not studied', value: stats.notStudied, color: '#ebe8f5' },
  ].filter((item) => item.value > 0) : [], [stats]);

  const reviewDecks = useMemo(() => (stats?.perDeck || [])
    .filter((deck) => deck.needsReview > 0)
    .sort((a, b) => b.needsReview - a.needsReview)
    .slice(0, 3), [stats]);

  if (loading) return <Spinner />;
  if (error) return <div className="page-stack"><ErrorMessage message={error} /></div>;

  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const knownPercent = stats?.totalCards ? Math.round((stats.known / stats.totalCards) * 100) : 0;
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">{today.toUpperCase()}</span>
          <h1>Welcome back, {firstName} <span className="wave">✦</span></h1>
          <p>Ready to make a little progress today?</p>
        </div>
        <div className="quick-actions">
          <button className="button button-primary" onClick={() => navigate('/decks')}><Plus size={17} /> Create new deck</button>
          <button className="button button-secondary" onClick={() => navigate('/study')}><Play size={16} /> Start studying</button>
          <button className="button button-quiet" onClick={() => navigate('/quiz')}><ClipboardList size={16} /> Take a quiz</button>
        </div>
      </section>

      <div className="stats-grid">
        <article className="stat-tile">
          <div className="stat-icon lavender"><Layers3 size={20} /></div>
          <div><span>Total decks</span><strong>{dashboard.totalDecks}</strong><small>Learning collections</small></div>
          <ArrowUpRight className="stat-corner" size={17} />
        </article>
        <article className="stat-tile">
          <div className="stat-icon blue"><BookOpen size={20} /></div>
          <div><span>Total flashcards</span><strong>{dashboard.totalCards}</strong><small>Questions to practice</small></div>
          <ArrowUpRight className="stat-corner" size={17} />
        </article>
        <article className="stat-tile">
          <div className="stat-icon green"><CheckCircle2 size={20} /></div>
          <div><span>Cards mastered</span><strong>{dashboard.known}</strong><small>Latest result: Know It</small></div>
          <ArrowUpRight className="stat-corner" size={17} />
        </article>
        <article className="stat-tile">
          <div className="stat-icon amber"><RotateCcw size={20} /></div>
          <div><span>Need to review</span><strong>{dashboard.needsReview}</strong><small>Cards to revisit</small></div>
          <ArrowUpRight className="stat-corner" size={17} />
        </article>
      </div>

      <div className="dashboard-grid dashboard-grid-top">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div><h2>Weekly study activity</h2><p>Your study actions over the last 7 days</p></div>
            <span className="panel-pill"><Clock3 size={13} /> Last 7 days</span>
          </div>
          {activity.every((item) => item.studied === 0) ? (
            <div className="chart-empty"><div className="empty-icon"><Target size={21} /></div><strong>Your activity will appear here</strong><span>Study a few cards to start building your history.</span></div>
          ) : (
            <div className="activity-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activity} margin={{ top: 12, right: 12, left: -22, bottom: 0 }}>
                  <defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8a70ff" stopOpacity={0.23} /><stop offset="100%" stopColor="#8a70ff" stopOpacity={0.01} /></linearGradient></defs>
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#9294a6', fontSize: 12 }} dy={9} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#a2a4b2', fontSize: 11 }} />
                  <Tooltip contentStyle={{ border: '1px solid #eceaf4', borderRadius: 12, boxShadow: '0 12px 30px rgba(40,30,80,.08)' }} />
                  <Area type="monotone" dataKey="studied" name="Study actions" stroke="#7c5cfc" strokeWidth={2.5} fill="url(#activityFill)" activeDot={{ r: 5, fill: '#7c5cfc' }} />
                  <Area type="monotone" dataKey="known" name="Marked known" stroke="#55b99b" strokeWidth={1.8} fill="transparent" activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="panel progress-panel">
          <div className="panel-heading"><div><h2>Overall learning progress</h2><p>Your latest card status</p></div></div>
          <div className="progress-visual">
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={progressSlices.length ? progressSlices : [{ name: 'No cards', value: 1, color: '#ebe8f5' }]} dataKey="value" nameKey="name" innerRadius={51} outerRadius={67} paddingAngle={2} stroke="none">
                    {(progressSlices.length ? progressSlices : [{ name: 'No cards', color: '#ebe8f5' }]).map((slice, index) => <Cell key={`${slice.name}-${index}`} fill={slice.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center"><strong>{knownPercent}%</strong><span>mastered</span></div>
            </div>
            <div className="progress-legend">
              <div><i className="legend-dot dot-known" /><span>Known</span><strong>{stats.known}</strong></div>
              <div><i className="legend-dot dot-review" /><span>Need review</span><strong>{stats.needsReview}</strong></div>
              <div><i className="legend-dot dot-new" /><span>Not studied</span><strong>{stats.notStudied}</strong></div>
            </div>
          </div>
          <Link to="/statistics" className="text-link">View progress details <ArrowRight size={15} /></Link>
        </section>
      </div>

      <div className="dashboard-grid dashboard-grid-bottom">
        <section className="panel">
          <div className="panel-heading"><div><h2>Recently studied decks</h2><p>Pick up where you left off</p></div><Link to="/decks" className="text-link">All decks <ArrowRight size={15} /></Link></div>
          {dashboard.recentDecks.length === 0 ? (
            <div className="inline-empty"><div className="empty-icon"><Layers3 size={19} /></div><div><strong>No recent study sessions</strong><span>Your studied decks will show up here.</span></div><Link to="/decks" className="button button-soft">Explore decks</Link></div>
          ) : (
            <div className="recent-list">
              {dashboard.recentDecks.map((deck) => {
                const percent = deck.cardCount ? Math.round((deck.knownCount / deck.cardCount) * 100) : 0;
                return <Link to={`/decks/${deck._id}`} className="recent-deck-row" key={deck._id}>
                  <div className="deck-symbol"><BookOpen size={18} /></div>
                  <div className="recent-deck-copy"><strong>{deck.title}</strong><span>{deck.category} · {deck.cardCount} cards · {shortDate(deck.lastStudied)}</span><div className="mini-progress"><i style={{ width: `${percent}%` }} /></div></div>
                  <strong className="recent-percent">{percent}%</strong><ArrowUpRight size={16} className="muted-icon" />
                </Link>;
              })}
            </div>
          )}
        </section>

        <section className="panel review-panel">
          <div className="panel-heading"><div><h2>Recommended for review</h2><p>Decks with cards you marked for review</p></div><Sparkles size={18} className="brand-icon" /></div>
          {reviewDecks.length === 0 ? (
            <div className="chart-empty review-empty"><div className="empty-icon"><CheckCircle2 size={21} /></div><strong>You're all caught up</strong><span>No cards are currently marked for review.</span></div>
          ) : reviewDecks.map((deck) => (
            <Link key={deck._id} to={`/decks/${deck._id}/study`} className="review-item">
              <div className="review-item-icon"><RotateCcw size={16} /></div>
              <div><strong>{deck.title}</strong><span>{deck.needsReview} {deck.needsReview === 1 ? 'card' : 'cards'} to revisit</span></div>
              <ArrowRight size={16} className="muted-icon" />
            </Link>
          ))}
          <Link to="/quiz" className="review-quiz-cta"><ClipboardList size={17} /><span>Challenge yourself with a quiz</span><ArrowRight size={15} /></Link>
        </section>
      </div>
    </div>
  );
}
