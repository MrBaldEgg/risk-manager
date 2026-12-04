import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getQuestions, submitQuestionnaire } from '../api/questionnaire';
import { ApiError } from '../api/client';
import { categoryLabel } from '../constants/labels';
import type { QuestionResponse } from '../types/api';

export default function QuestionnairePage() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState<QuestionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    getQuestions()
      .then((data) => setQuestions([...data].sort((a, b) => a.order - b.order)))
      .catch((err) =>
        setLoadError(
          err instanceof ApiError ? err.message : 'Не удалось загрузить вопросы',
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const total = questions.length;
  const question = questions[current];

  const answeredRequired = useMemo(
    () => questions.filter((q) => q.is_required && answers[q.id]?.trim()).length,
    [questions, answers],
  );
  const requiredTotal = useMemo(
    () => questions.filter((q) => q.is_required).length,
    [questions],
  );

  const progress = total === 0 ? 0 : ((current + 1) / total) * 100;

  const currentAnswer = question ? (answers[question.id] ?? '') : '';
  const canProceed =
    !!question &&
    (!question.is_required || currentAnswer.trim().length > 0);

  const setAnswer = (text: string) => {
    if (!question) return;
    setAnswers((prev) => ({ ...prev, [question.id]: text }));
  };

  const goBack = () => {
    setSubmitError('');
    if (current > 0) setCurrent(current - 1);
  };

  const goNext = () => {
    setSubmitError('');
    if (current < total - 1) setCurrent(current + 1);
  };

  const skip = () => {
    if (!question || question.is_required) return;
    setAnswer('');
    if (current < total - 1) setCurrent(current + 1);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const payload = questions
        .filter((q) => answers[q.id]?.trim())
        .map((q) => ({ question_id: q.id, text: answers[q.id].trim() }));
      const analysis = await submitQuestionnaire(projectId, payload);
      navigate(`/projects/${projectId}/risks?analysis=${analysis.id}`);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Не удалось отправить анкету',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="muted">Загрузка вопросов…</p>;

  if (loadError) {
    return (
      <>
        <div className="form-error">{loadError}</div>
        <Link to={`/projects/${projectId}`} className="back-link">
          ← К проекту
        </Link>
      </>
    );
  }

  if (total === 0) {
    return (
      <>
        <p className="muted">Вопросы пока не загружены на сервере.</p>
        <Link to={`/projects/${projectId}`} className="back-link">
          ← К проекту
        </Link>
      </>
    );
  }

  const isLast = current === total - 1;

  return (
    <form onSubmit={onSubmit} className="questionnaire">
      <Link to={`/projects/${projectId}`} className="back-link">
        ← К проекту
      </Link>

      <div className="q-progress-wrap">
        <div className="q-progress-info">
          <span>
            Вопрос {current + 1} из {total}
          </span>
          <span className="muted">
            Отвечено обязательных: {answeredRequired} / {requiredTotal}
          </span>
        </div>
        <div className="q-progress-bar">
          <div
            className="q-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="q-card">
        <span className="q-category">{categoryLabel(question.category)}</span>
        <h2 className="q-text">{question.text}</h2>
        {question.hint && <p className="q-hint">{question.hint}</p>}

        <label className="q-answer">
          Ваш ответ
          <textarea
            value={currentAnswer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={5}
            maxLength={2000}
            placeholder={
              question.is_required
                ? 'Введите ответ — это поле обязательное'
                : 'Можно оставить пустым, чтобы пропустить'
            }
          />
        </label>
        <div className="q-meta">
          {currentAnswer.length} / 2000
          {question.is_required && (
            <span className="q-required">обязательный вопрос</span>
          )}
        </div>
      </div>

      {submitError && <div className="form-error">{submitError}</div>}

      <div className="q-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={goBack}
          disabled={current === 0 || submitting}
        >
          Назад
        </button>

        <div className="q-actions-right">
          {!question.is_required && !currentAnswer.trim() && !isLast && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={skip}
              disabled={submitting}
            >
              Пропустить
            </button>
          )}

          {!isLast && (
            <button
              type="button"
              className="btn"
              onClick={goNext}
              disabled={!canProceed || submitting}
            >
              Далее
            </button>
          )}

          {isLast && (
            <button type="submit" className="btn" disabled={!canProceed || submitting}>
              {submitting ? 'Отправляем…' : 'Завершить и создать анализ'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}