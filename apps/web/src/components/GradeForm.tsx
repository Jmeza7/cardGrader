import {
  computeGrade,
  MAX_GRADE,
  MIN_GRADE,
  SUBGRADE_KEYS,
  SUBGRADE_WEIGHTS,
  type GradeBreakdown,
  type Subgrades,
} from '@card-grader/core';
import { useState, type FormEvent } from 'react';
import { errorMessage } from '../api.ts';

const SCORES = Array.from({ length: MAX_GRADE - MIN_GRADE + 1 }, (_, index) => MIN_GRADE + index);

function completeGrades(draft: Partial<Subgrades>): Subgrades | null {
  const { centering, corners, edges, surface } = draft;
  return centering && corners && edges && surface ? { centering, corners, edges, surface } : null;
}

interface Props {
  saved: Subgrades | null;
  onSave: (subgrades: Subgrades) => Promise<void>;
}

/** Scores the four subgrades and explains the resulting grade before saving it. */
export function GradeForm({ saved, onSave }: Props) {
  const [draft, setDraft] = useState<Partial<Subgrades>>(saved ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = completeGrades(draft);
  const changed = SUBGRADE_KEYS.some((key) => draft[key] !== saved?.[key]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!complete) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(complete);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="grade-form" onSubmit={(event) => void submit(event)}>
      {SUBGRADE_KEYS.map((key) => (
        <fieldset key={key} disabled={saving}>
          <legend>
            {key} <span className="muted">{SUBGRADE_WEIGHTS[key]}%</span>
          </legend>
          <div className="scale">
            {SCORES.map((score) => (
              <label key={score}>
                <input
                  type="radio"
                  name={key}
                  value={score}
                  checked={draft[key] === score}
                  onChange={() => setDraft({ ...draft, [key]: score })}
                />
                <span>{score}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div aria-live="polite">
        {complete ? (
          <Breakdown grade={computeGrade(complete)} />
        ) : (
          <p className="muted">Score all four from 1 (worst) to 10 (best) to see the final grade.</p>
        )}
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {changed && (
        <div className="actions">
          <button type="submit" className="primary" disabled={!complete || saving}>
            {saving ? 'Saving…' : 'Save grade'}
          </button>
          <button type="button" disabled={saving} onClick={() => setDraft(saved ?? {})}>
            Discard changes
          </button>
        </div>
      )}
    </form>
  );
}

function Breakdown({ grade }: { grade: GradeBreakdown }) {
  return (
    <table className="breakdown">
      <tbody>
        <tr>
          <th scope="row">Weighted average</th>
          <td className="number">{grade.weightedAverage.toFixed(2)}</td>
        </tr>
        <tr>
          <th scope="row">Rounded</th>
          <td className="number">{grade.roundedAverage}</td>
        </tr>
        <tr>
          <th scope="row">
            Highest grade allowed
            <span className="muted">
              {grade.worstSubgrade === MAX_GRADE
                ? ' (no subgrade limits it)'
                : ` (worst subgrade, ${grade.worstSubgrade}, plus 1)`}
            </span>
          </th>
          <td className="number">{grade.cap}</td>
        </tr>
        <tr className="total">
          <th scope="row">
            Final grade
            {grade.capped && <span className="muted"> (lowered by the worst subgrade)</span>}
          </th>
          <td className="number">{grade.finalGrade}</td>
        </tr>
      </tbody>
    </table>
  );
}
