// Step 5 of 5 — added alongside the vertical rail (Phase 3
// refinement). A plain read-back of what's about to be submitted, not a
// new data-entry surface — every field here is already set on an
// earlier step; this just confirms it before Save as Draft / Submit for
// Submit, which moved here from the Builder step's old top bar.
import { dcGoalLabel } from '../reducer/labelMeta';
import { MILESTONE_OFFERS } from '../data/sharedConstants';
import { dcConversionSentence } from '../data/conversionWindow';
import { dcQuietHoursSentence } from '../data/quietHours';
import { DC_NODE_META } from '../data/nodeMeta';
import { FilterReadback } from '../components/FilterReadback';
import { ImportedFilePanel } from '../components/ImportedFilePanel';
import type { DripQuietHours, DripGoal, DripGraph } from '../data/graphTypes';

export function ReviewStep({
  name,
  description,
  issuer,
  applyToAllPrograms,
  programs,
  journey,
  batch,
  offer,
  controlPct,
  startDate,
  endDate,
  allowReEntry,
  reEntryCooloffDuration,
  reEntryCooloffUnit,
  dnc,
  npa,
  quietHours,
  goal,
  graph,
  validationMessage,
  onSaveDraft,
  onSubmit,
  importedJson,
  importedAt,
}: {
  name: string;
  description: string;
  issuer: string;
  applyToAllPrograms: boolean;
  programs: string[];
  journey: string;
  batch: string;
  offer: string;
  controlPct: number;
  startDate: string;
  endDate: string;
  allowReEntry: boolean;
  reEntryCooloffDuration: number;
  reEntryCooloffUnit: 'days' | 'hours';
  dnc: boolean;
  npa: boolean;
  quietHours: DripQuietHours;
  goal: DripGoal | null;
  graph: DripGraph;
  validationMessage: string | null;
  onSaveDraft: () => void;
  onSubmit: () => void;
  importedJson?: string;
  importedAt?: string;
}) {
  const entryNode = graph.rootId ? graph.nodes[graph.rootId] : null;
  const stepCount = Object.keys(graph.nodes).length;

  return (
    <div className="dcb-mid-inner">
      <h1 className="wiz-heading">Nice work! Let's do a final check</h1>
      <p className="wiz-sub">{name || 'Untitled campaign'}</p>

      {validationMessage && <div className="dcb-validation-banner">⚠ {validationMessage}</div>}

      <div className="wiz-section">
        <div className="wiz-group-label">Campaign</div>
        <div className="review-row-main">{name || <span className="dl-row-sub">Untitled campaign</span>}</div>
        {description && <div className="dl-row-sub">{description}</div>}
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Scope</div>
        <div className="review-row-main">{issuer || <span className="dl-row-sub">No issuer set</span>}</div>
        {issuer && <div className="dl-row-sub">{applyToAllPrograms ? 'All current and future programs' : programs.length ? programs.join(', ') : 'No programs selected'}</div>}
        {journey && <div className="dl-row-sub">{journey} · {batch || 'every batch'}</div>}
        {offer && <div className="dl-row-sub">Milestone: {MILESTONE_OFFERS.find((o) => o.id === offer)?.name || offer}</div>}
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Experimentation</div>
        <div className="review-row-main">{controlPct}% held back as control</div>
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Re-entry</div>
        <div className="review-row-main">
          {allowReEntry
            ? reEntryCooloffDuration > 0
              ? `Allowed, ${reEntryCooloffDuration} ${reEntryCooloffUnit} after exit`
              : 'Allowed, immediately after exit'
            : 'Not allowed'}
        </div>
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Schedule</div>
        <div className="review-row-main">{startDate ? `Starts ${startDate.replace('T', ' ')}` : 'Starts as soon as it is submitted'}</div>
        {endDate && <div className="dl-row-sub">Ends {endDate.replace('T', ' ')}</div>}
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Goal</div>
        <div className="review-row-main">{dcGoalLabel(goal) || <span className="dl-row-sub">No goal defined — independent checkpoints</span>}</div>
        {goal?.eventType ? (
          <>
            <div className="review-row-main">{dcConversionSentence(goal)}</div>
            <div className="review-row-main">
              {goal.exitOnConversion === false
                ? 'Customers carry on through the journey after converting.'
                : 'Customers stop receiving messages once they convert, wherever they are in the journey.'}
            </div>
          </>
        ) : null}
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Journey</div>
        {entryNode ? (
          <>
            <div className="review-row-main">
              {DC_NODE_META[entryNode.type].type} · {entryNode.label}
            </div>
            <div className="dl-row-sub">
              {stepCount} step{stepCount === 1 ? '' : 's'} total
            </div>
          </>
        ) : (
          <div className="review-row-main">
            <span className="dl-row-sub">No entry step added yet</span>
          </div>
        )}
      </div>

      <FilterReadback graph={graph} />

      <div className="wiz-section">
        <div className="wiz-group-label">Guardrails</div>
        <div className="review-row-main">
          {dnc || npa ? [dnc && 'DNC', npa && 'NPA'].filter(Boolean).join(', ') : <span className="dl-row-sub">No exclusion lists applied</span>}
        </div>
        <div className="review-row-main">{dcQuietHoursSentence(quietHours)}</div>
      </div>

      {/* An imported campaign lands in the builder, so the file it came from
          has to be reachable from here too — not only from the read-only
          view a submitted campaign opens in. Above the footer, because that
          footer is sticky to the viewport bottom and would cover it. */}
      <ImportedFilePanel campaign={{ name, importedJson, importedAt }} />

      <div className="dcb-step-footer">
        <button className="btn secondary" onClick={onSaveDraft}>
          Save as Draft
        </button>
        <button className="btn primary" onClick={onSubmit}>
          Submit
        </button>
      </div>
    </div>
  );
}
