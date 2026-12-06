import { useEffect, useState } from 'react';
import { tooltipProps, useChartColors } from '../theme.js';
import { Link } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { CheckCircle2, ThumbsUp, RotateCcw, History } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import StudyHistory from '../components/StudyHistory';


// "2026-11-28" -> "Nov 28"
const shortDate = (isoDay) => {
  const [y, m, d] = isoDay.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export default function Statistics() {
  const [data, setData] = useState(null);
  const [quizHistory, setQuizHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const colors = useChartColors();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    Promise.all([api.get('/stats', { params: { tz } }), api.get('/quizzes/history')])
      .then(([statsResponse, quizResponse]) => {
        setData(statsResponse.data);
        setQuizHistory(quizResponse.data);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} />;

  const pieData = [
    { name: 'Known', value: data.known, color: colors.known },
    { name: 'Need review', value: data.needsReview, color: colors.review },
    { name: 'Not studied', value: data.notStudied, color: colors.notStudied },
  ].filter((slice) => slice.value > 0);

  const activityData = data.activity.map((a) => ({
    label: shortDate(a.date),
    Known: a.known,
    'Need review': a.needsReview,
  }));
  const hasActivity = data.activity.some((a) => a.known + a.needsReview > 0);

  return (
    <div className="page-stack">
      <div className="page-heading-row">
        <div><span className="eyebrow">YOUR LEARNING JOURNEY</span><h1>My Progress</h1><p>See what you have learned and where to focus next.</p></div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Cards studied" value={`${data.studied} / ${data.totalCards}`} icon={CheckCircle2} color="sky" />
        <StatCard label="Cards known" value={data.known} icon={ThumbsUp} color="indigo" />
        <StatCard label="Need review" value={data.needsReview} icon={RotateCcw} color="amber" />
        <StatCard label="Total study actions" value={data.totalReviews} icon={History} color="indigo" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Donut chart */}
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-semibold ui-text-ink">Card status</h2>
          {data.totalCards === 0 ? (
            <EmptyState title="No flashcards yet" message="Add flashcards to see your progress.">
              <Link to="/decks" className="button button-primary">Go to My Decks</Link>
            </EmptyState>
          ) : (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={95}
                      paddingAngle={2}
                    >
                      {pieData.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip {...tooltipProps(colors)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
                {[
                  ['Known', data.known, colors.known],
                  ['Need review', data.needsReview, colors.review],
                  ['Not studied', data.notStudied, colors.notStudied],
                ].map(([name, value, color]) => (
                  <li key={name} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                    {name}: <span className="font-semibold">{value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Bar chart */}
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-semibold ui-text-ink">Last 14 days</h2>
          {!hasActivity ? (
            <EmptyState
              title="No study activity yet"
              message="Study some flashcards and your daily activity will appear here."
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" tick={{ fill: colors.axis, fontSize: 12 }} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fill: colors.axisSoft, fontSize: 12 }} />
                  <Tooltip {...tooltipProps(colors)} />
                  <Legend />
                  <Bar dataKey="Known" stackId="a" fill={colors.known} />
                  <Bar dataKey="Need review" stackId="a" fill={colors.review} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Progress per deck */}
      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold ui-text-ink">Progress per deck</h2>
        {data.perDeck.length === 0 ? (
          <EmptyState title="No decks yet" message="Create a deck to track your progress.">
            <Link to="/decks" className="button button-primary">Go to My Decks</Link>
          </EmptyState>
        ) : (
          <ul className="space-y-5">
            {data.perDeck.map((deck) => {
              const width = (n) => (deck.cardCount > 0 ? (n / deck.cardCount) * 100 : 0);
              const percentKnown =
                deck.cardCount > 0 ? Math.round((deck.known / deck.cardCount) * 100) : 0;
              return (
                <li key={deck._id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/decks/${deck._id}`}
                        className="block truncate font-medium ui-text-ink ui-hover-brand"
                      >
                        {deck.title}
                      </Link>
                      <p className="text-xs ui-text-muted">
                        {deck.category} · {deck.studied} of {deck.cardCount}{' '}
                        {deck.cardCount === 1 ? 'card' : 'cards'} studied
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-green-600">{percentKnown}% known</span>
                  </div>
                  <div className="mt-2 flex h-2.5 overflow-hidden rounded-full ui-bg-track">
                    <div className="bg-green-500" style={{ width: `${width(deck.known)}%` }} />
                    <div className="bg-amber-400" style={{ width: `${width(deck.needsReview)}%` }} />
                  </div>
                  <p className="mt-1 text-xs ui-text-muted">
                    {deck.known} known · {deck.needsReview} need review ·{' '}
                    {Math.max(deck.cardCount - deck.studied, 0)} not studied
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <StudyHistory />

      <section className="panel">
        <div className="panel-heading"><div><h2>Quiz performance</h2><p>Your latest saved quiz attempts</p></div></div>
        {quizHistory.length === 0 ? (
          <div className="history-empty"><span className="empty-icon"><History size={19} /></span><strong>No quiz results yet</strong><small>Complete a practice quiz to see your scores here.</small><Link to="/quiz" className="button button-soft">Start a quiz</Link></div>
        ) : (
          <div className="quiz-history-list">{quizHistory.slice(0, 6).map((attempt) => (
            <div className="quiz-history-row quiz-history-static" key={attempt._id}><span className="history-score-bubble">{attempt.scorePercentage}%</span><span className="history-info"><strong>{attempt.deckTitle}</strong><small>{attempt.score}/{attempt.totalQuestions} correct · {new Date(attempt.completedAt).toLocaleDateString()}</small></span><span className="panel-pill">{attempt.quizType === 'multiple_choice' ? 'Multiple choice' : 'Short answer'}</span></div>
          ))}</div>
        )}
      </section>
    </div>
  );
}