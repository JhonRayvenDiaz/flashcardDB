import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList, Sparkles, BookOpen, CheckCircle2, XCircle, ArrowRight,
  ArrowLeft, RotateCcw, Trophy, Clock3, Brain, ListChecks, CircleHelp,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

const formatDate = (date) => date ? new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

export default function Quiz() {
  const [decks, setDecks] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deckId, setDeckId] = useState('');
  const [quizType, setQuizType] = useState('multiple_choice');
  const [difficulty, setDifficulty] = useState('medium');
  const [difficultyStats, setDifficultyStats] = useState({ easy: { count: 0, distinctAnswers: 0 }, medium: { count: 0, distinctAnswers: 0 }, hard: { count: 0, distinctAnswers: 0 } });
  const [questionCount, setQuestionCount] = useState('5');
  const [phase, setPhase] = useState('setup');
  const [attemptId, setAttemptId] = useState('');
  const [deckTitle, setDeckTitle] = useState('');
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);

  const selectedDeck = decks.find((deck) => deck._id === deckId);
  const selectedDeckId = selectedDeck?._id;
  const currentQuestion = questions[questionIndex];
  const currentDifficultyStats = difficultyStats[difficulty] || { count: 0, distinctAnswers: 0 };
  const canUseMultipleChoice = currentDifficultyStats.distinctAnswers >= 4;
  const questionCountOptions = useMemo(() => {
    const max = Math.min(currentDifficultyStats.count, 30);
    return Array.from({ length: max }, (_, index) => index + 1);
  }, [currentDifficultyStats.count]);

  // The user's unfinished quiz, if any (GET /api/quizzes/active). A failure just hides the banner.
  const loadActiveQuiz = useCallback(async () => {
    try {
      const response = await api.get('/quizzes/active');
      setActiveQuiz(response.data);
    } catch {
      setActiveQuiz(null);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deckResponse, historyResponse] = await Promise.all([
        api.get('/decks'),
        api.get('/quizzes/history'),
      ]);
      setDecks(deckResponse.data);
      setHistory(historyResponse.data);
      setDeckId((current) => current || deckResponse.data[0]?._id || '');
      loadActiveQuiz();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [loadActiveQuiz]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!selectedDeckId) return undefined;
    let active = true;
    api.get(`/decks/${selectedDeckId}/cards`)
      .then((response) => {
        if (!active) return;
        const next = {
          easy: { count: 0, answers: new Set() },
          medium: { count: 0, answers: new Set() },
          hard: { count: 0, answers: new Set() },
        };
        response.data.forEach((card) => {
          const level = card.difficulty || 'medium';
          if (!next[level]) return;
          next[level].count += 1;
          next[level].answers.add(String(card.answer || '').trim().toLowerCase());
        });
        setDifficultyStats(Object.fromEntries(Object.entries(next).map(([level, values]) => [level, { count: values.count, distinctAnswers: values.answers.size }])));
      })
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => { active = false; };
  }, [selectedDeckId]);

  useEffect(() => {
    if (quizType === 'multiple_choice' && !canUseMultipleChoice && currentDifficultyStats.count > 0) {
      setQuizType('short_answer');
    }
  }, [quizType, canUseMultipleChoice, currentDifficultyStats.count]);

  useEffect(() => {
    if (selectedDeckId && currentDifficultyStats.count === 0) {
      const availableLevel = ['medium', 'easy', 'hard'].find((level) => difficultyStats[level].count > 0);
      if (availableLevel && availableLevel !== difficulty) setDifficulty(availableLevel);
    }
  }, [selectedDeckId, difficultyStats, currentDifficultyStats.count, difficulty]);

  useEffect(() => {
    if (questionCountOptions.length && !questionCountOptions.includes(Number(questionCount))) {
      setQuestionCount(String(Math.min(5, questionCountOptions.length)));
    }
  }, [questionCountOptions, questionCount]);

  const startQuiz = async (event) => {
    event.preventDefault();
    setError('');
    if (!selectedDeck) return setError('Choose a deck to begin.');
    setSubmitting(true);
    try {
      const response = await api.post('/quizzes/start', {
        deckId,
        quizType,
        difficulty,
        questionCount: Number(questionCount),
      });
      setAttemptId(response.data.attemptId);
      setDifficulty(response.data.difficulty || difficulty);
      setDeckTitle(response.data.deck.title);
      setQuestions(response.data.questions);
      setQuestionIndex(0);
      setAnswer('');
      setFeedback(null);
      setResult(null);
      setPhase('question');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitAnswer = async (event) => {
    event.preventDefault();
    if (!currentQuestion || !answer.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post(`/quizzes/${attemptId}/answer`, {
        questionIndex,
        answer: answer.trim(),
      });
      setFeedback(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const continueQuiz = async () => {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((index) => index + 1);
      setAnswer('');
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await api.post(`/quizzes/${attemptId}/complete`);
      setResult(response.data);
      setPhase('results');
      setActiveQuiz(null);
      const historyResponse = await api.get('/quizzes/history');
      setHistory(historyResponse.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const resumeQuiz = async () => {
    if (!activeQuiz) return;
    setError('');
    if (activeQuiz.nextQuestionIndex === null) {
      // Every question was already answered, so only the final score is missing
      setSubmitting(true);
      try {
        const response = await api.post(`/quizzes/${activeQuiz.attemptId}/complete`);
        setAttemptId(activeQuiz.attemptId);
        setDeckTitle(activeQuiz.deck.title);
        setResult(response.data);
        setPhase('results');
        setActiveQuiz(null);
        const historyResponse = await api.get('/quizzes/history');
        setHistory(historyResponse.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setAttemptId(activeQuiz.attemptId);
    setDifficulty(activeQuiz.difficulty || 'medium');
    setQuizType(activeQuiz.quizType);
    setDeckTitle(activeQuiz.deck.title);
    setQuestions(activeQuiz.questions);
    setQuestionIndex(activeQuiz.nextQuestionIndex);
    setAnswer('');
    setFeedback(null);
    setResult(null);
    setPhase('question');
  };

  const discardQuiz = async () => {
    if (!activeQuiz) return;
    setError('');
    try {
      await api.delete(`/quizzes/${activeQuiz.attemptId}`);
      setActiveQuiz(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const restartSetup = () => {
    setPhase('setup');
    loadActiveQuiz();
    setAttemptId('');
    setQuestions([]);
    setQuestionIndex(0);
    setAnswer('');
    setFeedback(null);
    setResult(null);
    setError('');
  };

  const openReview = async (id) => {
    setReviewLoading(true);
    setError('');
    try {
      const response = await api.get(`/quizzes/${id}/review`);
      setResult(response.data);
      setAttemptId(id);
      setDifficulty(response.data.difficulty || 'medium');
      setQuizType(response.data.quizType || 'multiple_choice');
      setDeckTitle(response.data.deckTitle);
      setPhase('results');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) return <Spinner />;

  if (phase === 'question' && currentQuestion) {
    const progress = ((questionIndex + 1) / questions.length) * 100;
    return (
      <div className="quiz-workspace page-stack">
        <div className="quiz-topline">
          <button className="button button-quiet" onClick={restartSetup}><ArrowLeft size={16} /> Exit quiz</button>
          <span className="quiz-deck-name"><BookOpen size={15} /> {deckTitle} · {difficulty}</span>
          <span className="quiz-counter">Question {questionIndex + 1} of {questions.length}</span>
        </div>
        <div className="quiz-progress-track"><i style={{ width: `${progress}%` }} /></div>

        <section className="quiz-question-panel">
          <div className="quiz-question-meta"><span className="eyebrow">{difficulty.toUpperCase()} · {quizType === 'multiple_choice' ? 'MULTIPLE CHOICE' : 'SHORT ANSWER'}</span><span><Clock3 size={14} /> Take your time</span></div>
          <div className="quiz-question-number">QUESTION {String(questionIndex + 1).padStart(2, '0')}</div>
          <h1>{currentQuestion.question}</h1>
          <p className="quiz-instruction">{quizType === 'multiple_choice' ? 'Choose the best answer from the options below.' : 'Write the answer you remember from your flashcard.'}</p>

          <form onSubmit={submitAnswer}>
            {quizType === 'multiple_choice' ? (
              <div className="quiz-options">
                {currentQuestion.options.map((option, index) => {
                  const optionLabel = String.fromCharCode(65 + index);
                  const selected = answer === option;
                  const correctOption = feedback?.correctAnswer === option;
                  return <button
                    type="button"
                    key={`${option}-${index}`}
                    className={`quiz-option${selected ? ' selected' : ''}${feedback && correctOption ? ' option-correct' : ''}${feedback && selected && !feedback.isCorrect ? ' option-wrong' : ''}`}
                    onClick={() => !feedback && setAnswer(option)}
                    disabled={Boolean(feedback)}
                  ><span className="option-key">{optionLabel}</span><span>{option}</span>{feedback && correctOption && <CheckCircle2 size={18} className="feedback-correct-icon" />}</button>;
                })}
              </div>
            ) : (
              <div className="short-answer-field">
                <label htmlFor="quizAnswer">Your answer</label>
                <textarea id="quizAnswer" rows={3} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Type your answer here..." disabled={Boolean(feedback)} />
              </div>
            )}

            {feedback && (
              <div className={`quiz-feedback ${feedback.isCorrect ? 'is-correct' : 'is-wrong'}`}>
                {feedback.isCorrect ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                <div><strong>{feedback.isCorrect ? 'That is correct!' : 'Not quite. Keep learning!'}</strong><span>{feedback.isCorrect ? 'Nice work. You got this one right.' : `Correct answer: ${feedback.correctAnswer}`}</span></div>
              </div>
            )}
            <ErrorMessage message={error} />
            <div className="quiz-question-actions">
              {!feedback ? <button className="button button-primary" type="submit" disabled={!answer.trim() || submitting}>{submitting ? 'Checking answer...' : 'Submit answer'} <ArrowRight size={16} /></button> : <button className="button button-primary" type="button" onClick={continueQuiz} disabled={submitting}>{submitting ? 'Saving result...' : questionIndex === questions.length - 1 ? 'See my results' : 'Next question'} <ArrowRight size={16} /></button>}
            </div>
          </form>
        </section>
        <p className="quiz-footer-note"><Sparkles size={14} /> Every practice round helps strengthen what you know.</p>
      </div>
    );
  }

  if (phase === 'results' && result) {
    const percent = result.scorePercentage || 0;
    return (
      <div className="page-stack quiz-results-page">
        <div className="results-hero">
          <div className="results-trophy"><Trophy size={30} /></div>
          <span className="eyebrow">QUIZ COMPLETED</span>
          <h1>{percent >= 80 ? 'Excellent work!' : percent >= 60 ? 'Good effort!' : 'Keep practicing!'}</h1>
          <p>You finished the {result.deckTitle} {result.difficulty || difficulty} · {result.quizType === 'short_answer' ? 'short answer' : 'multiple choice'} practice quiz.</p>
          <div className="results-score"><strong>{percent}%</strong><span>{result.score} correct out of {result.totalQuestions}</span></div>
          <div className="results-score-track"><i style={{ width: `${percent}%` }} /></div>
        </div>

        <div className="results-summary-grid">
          <div className="result-stat"><CheckCircle2 size={19} /><span>Correct</span><strong>{result.score}</strong></div>
          <div className="result-stat result-stat-wrong"><XCircle size={19} /><span>Incorrect</span><strong>{result.totalQuestions - result.score}</strong></div>
          <div className="result-stat result-stat-total"><ListChecks size={19} /><span>Total questions</span><strong>{result.totalQuestions}</strong></div>
        </div>

        <section className="panel review-answers-panel">
          <div className="panel-heading"><div><h2>Review your answers</h2><p>Use these explanations to guide your next study session.</p></div><span className="panel-pill">{result.questions.length} questions</span></div>
          <div className="answer-review-list">
            {result.questions.map((question, index) => (
              <article className={`answer-review-item ${question.isCorrect ? 'answer-review-correct' : 'answer-review-wrong'}`} key={`${question.flashcardId}-${index}`}>
                <div className="answer-review-number">{String(index + 1).padStart(2, '0')}</div>
                <div className="answer-review-copy"><strong>{question.question}</strong><span>Your answer: {question.userAnswer || 'No answer'}</span>{!question.isCorrect && <span className="correct-answer-text">Correct answer: {question.correctAnswer}</span>}</div>
                <span className={`answer-result-tag ${question.isCorrect ? 'tag-correct' : 'tag-wrong'}`}>{question.isCorrect ? 'Correct' : 'Review'}</span>
              </article>
            ))}
          </div>
        </section>
        <div className="results-actions"><button className="button button-primary" onClick={restartSetup}><RotateCcw size={16} /> Take another quiz</button><Link to="/dashboard" className="button button-secondary">Back to dashboard</Link></div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-heading-row">
        <div><span className="eyebrow">TEST WHAT YOU KNOW</span><h1>Quiz & Practice</h1><p>Turn your flashcards into a quick knowledge check.</p></div>
        <div className="heading-art-icon"><ClipboardList size={24} /></div>
      </section>
      <ErrorMessage message={error} />
      {activeQuiz && (
        <section className="panel quiz-resume-panel">
          <div>
            <strong>You have an unfinished quiz</strong>
            <p>{activeQuiz.deck.title} · {activeQuiz.answeredCount} of {activeQuiz.totalQuestions} questions answered</p>
          </div>
          <div className="quiz-resume-actions">
            <button type="button" className="button button-secondary" onClick={discardQuiz} disabled={submitting}>Discard</button>
            <button type="button" className="button button-primary" onClick={resumeQuiz} disabled={submitting}>Resume quiz</button>
          </div>
        </section>
      )}
      {decks.length === 0 ? (
        <section className="panel empty-feature-panel"><div className="empty-icon"><BookOpen size={24} /></div><h2>Create a deck first</h2><p>Add flashcards to a deck, then come back here to generate a quiz from your own study material.</p><Link className="button button-primary" to="/decks">Go to My Decks <ArrowRight size={16} /></Link></section>
      ) : (
        <div className="quiz-setup-grid">
          <section className="panel quiz-setup-panel">
            <div className="panel-heading"><div><h2>Set up your practice</h2><p>Choose what you want to review today.</p></div><span className="setup-step">01 / 01</span></div>
            <form onSubmit={startQuiz} className="quiz-setup-form">
              <div className="setup-field"><label htmlFor="quizDeck">Choose a deck</label><select id="quizDeck" value={deckId} onChange={(event) => setDeckId(event.target.value)} required>{decks.map((deck) => <option key={deck._id} value={deck._id}>{deck.title} · {deck.cardCount} cards</option>)}</select>{selectedDeck && <small>{selectedDeck.category} · {selectedDeck.cardCount} flashcards available</small>}</div>
              <div className="setup-field"><label htmlFor="quizDifficulty">Difficulty</label><select id="quizDifficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>{['easy', 'medium', 'hard'].map((level) => <option key={level} value={level} disabled={difficultyStats[level].count === 0}>{level[0].toUpperCase() + level.slice(1)} · {difficultyStats[level].count} cards</option>)}</select><small>Difficulty is based on the level assigned to each flashcard.</small></div>
              <div className="setup-field"><label>Quiz type</label><div className="quiz-type-options">
                <button type="button" className={`quiz-type-card${quizType === 'multiple_choice' ? ' chosen' : ''}`} onClick={() => setQuizType('multiple_choice')} disabled={!canUseMultipleChoice}>
                  <span className="quiz-type-icon"><ListChecks size={19} /></span><strong>Multiple choice</strong><small>Choose one answer from four options.</small>{!canUseMultipleChoice && <em>Needs 4 different answers</em>}
                </button>
                <button type="button" className={`quiz-type-card${quizType === 'short_answer' ? ' chosen' : ''}`} onClick={() => setQuizType('short_answer')}>
                  <span className="quiz-type-icon"><Brain size={19} /></span><strong>Short answer</strong><small>Recall the answer and type it yourself.</small>
                </button>
              </div></div>
              <div className="setup-field"><label htmlFor="questionCount">Number of questions</label><select id="questionCount" value={questionCount} onChange={(event) => setQuestionCount(event.target.value)} disabled={questionCountOptions.length === 0}>{questionCountOptions.length ? questionCountOptions.map((count) => <option key={count} value={count}>{count} {count === 1 ? 'question' : 'questions'}</option>) : <option value="">No cards at this level</option>}</select><small>{currentDifficultyStats.count ? `Questions are selected from ${difficulty} flashcards in your chosen deck.` : `This deck has no ${difficulty} flashcards. Choose another difficulty or update the difficulty of cards in the deck.`}</small></div>
              <div className="quiz-setup-note"><CircleHelp size={17} /><span>For multiple choice, answer options are created from other answers in the same deck. Short answers are checked without case sensitivity and with extra spaces ignored.</span></div>
              <button type="submit" className="button button-primary quiz-start-button" disabled={submitting || !selectedDeck || currentDifficultyStats.count === 0}>{submitting ? 'Preparing your quiz...' : 'Generate quiz'} <ArrowRight size={17} /></button>
            </form>
          </section>
          <aside className="quiz-side-column">
            <section className="quiz-tip-card"><div className="tip-spark"><Sparkles size={18} /></div><span className="eyebrow">A LITTLE STUDY TIP</span><h3>Try to recall before you reveal.</h3><p>Give your memory a moment to work. Thinking through an answer is part of learning it.</p></section>
            <section className="panel quiz-history-panel"><div className="panel-heading"><div><h2>Recent quiz results</h2><p>Your latest practice sessions</p></div><Clock3 size={17} className="muted-icon" /></div>
              {history.length === 0 ? <div className="history-empty"><span className="empty-icon"><ClipboardList size={19} /></span><strong>No quizzes yet</strong><small>Your completed quizzes will appear here.</small></div> : <div className="quiz-history-list">{history.slice(0, 5).map((item) => <button className="quiz-history-row" key={item._id} onClick={() => openReview(item._id)} disabled={reviewLoading}><span className="history-score-bubble">{item.scorePercentage}%</span><span className="history-info"><strong>{item.deckTitle}</strong><small>{item.score}/{item.totalQuestions} correct · {item.difficulty} · {formatDate(item.completedAt)}</small></span><ArrowRight size={15} className="muted-icon" /></button>)}</div>}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
