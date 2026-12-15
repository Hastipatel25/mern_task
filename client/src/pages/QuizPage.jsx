import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

export function QuizPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [questions, setQuestions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newQuestion, setNewQuestion] = useState({
    question: '',
    option0: '',
    option1: '',
    option2: '',
    option3: '',
    correctOptionIndex: '0',
  });

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/quiz/questions');
      setQuestions(data.questions || []);
      setAttempts(data.attempts || []);
    } catch (err) {
      setError(err.message || 'Failed to load quiz questions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/quiz/questions')
      .then((data) => {
        if (!cancelled) {
          setQuestions(data.questions || []);
          setAttempts(data.attempts || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load quiz questions');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function selectOption(questionId, optionIdx) {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  }

  async function handleSubmitQuiz() {
    setError('');
    setSuccess('');

    const answers = questions
      .filter((q) => selectedAnswers[q._id] !== undefined)
      .map((q) => ({
        questionId: q._id,
        selectedOptionIndex: selectedAnswers[q._id],
      }));

    if (answers.length === 0) {
      setError('Please answer at least one question before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiFetch('/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setSubmissionResult(result);
      if (result.attempt) {
        setAttempts((prev) => [result.attempt, ...prev].slice(0, 10));
      }
      setSuccess('Quiz scored on the server!');
    } catch (err) {
      setError(err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetake() {
    setSelectedAnswers({});
    setSubmissionResult(null);
    setCurrentIndex(0);
    setSuccess('');
    setError('');
  }

  async function handleAddQuestion(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const options = [
      newQuestion.option0.trim(),
      newQuestion.option1.trim(),
      newQuestion.option2.trim(),
      newQuestion.option3.trim(),
    ].filter(Boolean);

    if (!newQuestion.question.trim() || options.length < 2) {
      setError('Question text and at least 2 options are required.');
      return;
    }

    const correctIdx = Number(newQuestion.correctOptionIndex);
    if (correctIdx < 0 || correctIdx >= options.length) {
      setError('Correct option index must refer to a filled option.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/quiz/questions', {
        method: 'POST',
        body: JSON.stringify({
          question: newQuestion.question.trim(),
          options,
          correctOptionIndex: correctIdx,
        }),
      });
      setNewQuestion({
        question: '',
        option0: '',
        option1: '',
        option2: '',
        option3: '',
        correctOptionIndex: '0',
      });
      setSuccess('New question added to quiz.');
      await loadQuiz();
    } catch (err) {
      setError(err.message || 'Failed to add question');
    } finally {
      setSubmitting(false);
    }
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Quiz App</h1>
          <p className="page-subheading">
            Answer one question at a time. Answers are never exposed to the browser and scores are calculated on the server.
          </p>
        </div>
        <span className="stat-pill">{questions.length} questions</span>
      </div>

      <AlertBanner
        message={error}
        onRetry={loadQuiz}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading quiz questions...</p>
        </div>
      ) : questions.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>No quiz questions available</h3>
          <p>Ask an Admin to add questions to begin.</p>
        </div>
      ) : submissionResult ? (
        <section className="panel quiz-result-panel">
          <span className="eyebrow">Server-Verified Result</span>
          <h2 className="quiz-score-heading">
            Your Score: {submissionResult.score} / {submissionResult.totalQuestions} (
            {submissionResult.percentage}%)
          </h2>
          <p className="muted-sm">
            Answered {answeredCount} of {questions.length} questions.
          </p>

          <div className="quiz-breakdown">
            {questions.map((q, idx) => {
              const resItem = submissionResult.results?.find(
                (r) => r.questionId === q._id
              );
              return (
                <div
                  key={q._id}
                  className={`quiz-breakdown__row ${
                    resItem?.isCorrect ? 'is-correct' : 'is-wrong'
                  }`}
                >
                  <span>
                    Q{idx + 1}. {q.question}
                  </span>
                  <strong>{resItem?.isCorrect ? 'Correct' : 'Incorrect'}</strong>
                </div>
              );
            })}
          </div>

          <div className="panel__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleRetake}
            >
              Retake Quiz
            </button>
          </div>
        </section>
      ) : (
        <section className="panel quiz-panel">
          <div className="quiz-panel__top">
            <span className="stat-pill">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="muted-sm">
              {answeredCount} / {questions.length} answered
            </span>
          </div>

          <h2 className="quiz-question-text">{currentQuestion.question}</h2>

          <div className="quiz-options">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedAnswers[currentQuestion._id] === idx;
              return (
                <button
                  key={`${currentQuestion._id}-${idx}`}
                  type="button"
                  className={`quiz-option ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => selectOption(currentQuestion._id, idx)}
                >
                  <span className="quiz-option__letter">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="quiz-nav">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </button>

            <div className="item-card__actions">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                  }
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={submitting}
                  onClick={handleSubmitQuiz}
                >
                  {submitting ? 'Scoring...' : 'Submit Quiz'}
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {isAdmin && (
        <form className="panel" onSubmit={handleAddQuestion}>
          <h2 className="panel__title">Add Quiz Question (Admin Only)</h2>
          <div className="module-stack-sm">
            <div className="field">
              <label className="field__label">Question</label>
              <input
                type="text"
                className="field__input"
                placeholder="Enter question text..."
                value={newQuestion.question}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, question: e.target.value }))
                }
              />
            </div>
            <div className="form-grid-4">
              <input
                type="text"
                className="field__input"
                placeholder="Option A"
                value={newQuestion.option0}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, option0: e.target.value }))
                }
              />
              <input
                type="text"
                className="field__input"
                placeholder="Option B"
                value={newQuestion.option1}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, option1: e.target.value }))
                }
              />
              <input
                type="text"
                className="field__input"
                placeholder="Option C (optional)"
                value={newQuestion.option2}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, option2: e.target.value }))
                }
              />
              <input
                type="text"
                className="field__input"
                placeholder="Option D (optional)"
                value={newQuestion.option3}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, option3: e.target.value }))
                }
              />
            </div>
            <div className="field" style={{ maxWidth: '240px' }}>
              <label className="field__label">Correct Option</label>
              <select
                className="field__input"
                value={newQuestion.correctOptionIndex}
                onChange={(e) =>
                  setNewQuestion((p) => ({
                    ...p,
                    correctOptionIndex: e.target.value,
                  }))
                }
              >
                <option value="0">Option A</option>
                <option value="1">Option B</option>
                <option value="2">Option C</option>
                <option value="3">Option D</option>
              </select>
            </div>
          </div>
          <div className="panel__actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              Add Question
            </button>
          </div>
        </form>
      )}

      {attempts.length > 0 && (
        <section className="module-stack-sm">
          <h2 className="section-heading">Your Recent Quiz Attempts</h2>
          <div className="panel table-panel">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((att) => (
                    <tr key={att._id}>
                      <td>
                        <strong>
                          {att.score} / {att.totalQuestions}
                        </strong>
                      </td>
                      <td>{att.percentage}%</td>
                      <td>{new Date(att.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
