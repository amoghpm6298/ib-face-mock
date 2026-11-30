// Step 1 of 5 — plain sequential form page, no rail. Checked directly
// against Braze/MoEngage/CleverTap's own setup screens: all three treat
// campaign/journey setup as a simple form, not a persistent rail+content
// layout (that pattern belongs to composing one message with a literal
// preview, e.g. this app's Nudges wizard — it doesn't transfer here).
//
// Phase 3 (creation-flow refinement): regrouped around the user's own
// mental model — Campaign Details / Scope / Experimentation / Schedule —
// instead of the previous Identity/Scope/"Launch Settings" grouping that
// conflated control-group and timing into one bucket. Same fields, same
// data, same validation — this is an information-architecture and copy
// pass, not a new form.
import { PROGRAM_OPTIONS } from '../data/sharedConstants';
import { ChipPicker } from '../components/ChipPicker';
import { JOURNEY_OPTIONS, BATCH_OPTIONS, MILESTONE_OFFERS } from '../data/sharedConstants';

export function BasicDetailsStep({
  name,
  onNameChange,
  description,
  onDescriptionChange,
  issuer,
  onIssuerChange,
  applyToAllPrograms,
  onApplyToAllProgramsChange,
  programs,
  onProgramsChange,
  journey,
  onJourneyChange,
  batch,
  onBatchChange,
  offer,
  onOfferChange,
  controlPct,
  onControlPctChange,
  allowReEntry,
  onAllowReEntryChange,
  reEntryCooloffDuration,
  onReEntryCooloffDurationChange,
  reEntryCooloffUnit,
  onReEntryCooloffUnitChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onSaveDraft,
  onContinue,
}: {
  name: string;
  onNameChange: (v: string) => void;
  description: string;
  onDescriptionChange: (v: string) => void;
  issuer: string;
  onIssuerChange: (v: string) => void;
  applyToAllPrograms: boolean;
  onApplyToAllProgramsChange: (v: boolean) => void;
  programs: string[];
  onProgramsChange: (v: string[]) => void;
  journey: string;
  onJourneyChange: (v: string) => void;
  batch: string;
  onBatchChange: (v: string) => void;
  offer: string;
  onOfferChange: (v: string) => void;
  controlPct: number;
  onControlPctChange: (v: number) => void;
  allowReEntry: boolean;
  onAllowReEntryChange: (v: boolean) => void;
  reEntryCooloffDuration: number;
  onReEntryCooloffDurationChange: (v: number) => void;
  reEntryCooloffUnit: 'days' | 'hours';
  onReEntryCooloffUnitChange: (v: 'days' | 'hours') => void;
  startDate: string;
  onStartDateChange: (v: string) => void;
  endDate: string;
  onEndDateChange: (v: string) => void;
  onSaveDraft: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="dcb-mid-inner">
      <h1 className="wiz-heading">Let's start with some basic details</h1>
      <p className="wiz-sub">What is this campaign? Goal and journey come next.</p>

      <div className="wiz-section">
        <div className="f-group">
          <label className="f-label">Campaign name</label>
          <input className="f-input" type="text" value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>
        <div className="f-group">
          <label className="f-label">
            Description <span style={{ fontWeight: 400, color: 'var(--gray-500)' }}>(optional)</span>
          </label>
          <textarea
            className="f-input"
            rows={3}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="What this campaign is for, in a sentence or two"
          />
        </div>
      </div>

      <div className="wiz-section">
        <div className="f-group">
          <label className="f-label">Issuer</label>
          <select
            className="f-input"
            value={issuer}
            onChange={(e) => {
              onIssuerChange(e.target.value);
              onProgramsChange([]);
            }}
          >
            <option value="">Select Issuer</option>
            {Object.keys(PROGRAM_OPTIONS).map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </div>
        <div className="toggle-row">
          <div>
            <div className="toggle-row-label">Apply to all current and future programs</div>
            <div className="toggle-row-sub">Enabling this will apply to all current and future card programs</div>
          </div>
          <div className={`toggle ${applyToAllPrograms ? 'on' : ''}`} onClick={() => onApplyToAllProgramsChange(!applyToAllPrograms)} />
        </div>
        <div className="f-group">
          <label className="f-label">Program</label>
          {issuer ? (
            <div style={applyToAllPrograms ? { opacity: 0.5, pointerEvents: 'none' } : undefined}>
              <ChipPicker options={PROGRAM_OPTIONS[issuer] || []} selected={programs} onToggle={(v) => onProgramsChange(programs.includes(v) ? programs.filter((x) => x !== v) : [...programs, v])} />
            </div>
          ) : (
            <p className="f-hint" style={{ margin: '8px 0 0' }}>
              Select an issuer first
            </p>
          )}
          {applyToAllPrograms && (
            <p className="f-hint" style={{ margin: '8px 0 0' }}>
              All programs selected
            </p>
          )}
        </div>
      </div>

      {/* Scope, set once here rather than repeated on every filter row that
          needs it. The journey hands over a batch, so the audience arrives
          already defined and the filters only narrow it — drip never builds
          a cohort from nothing. The offer is what "Milestone progress"
          means, which is why those rows carry no offer of their own. */}
      <div className="wiz-section">
        <div className="wiz-group-label">Scope</div>
        <div className="f-row2">
          <div className="f-group">
            <label className="f-label">Journey</label>
            <select className="f-input" value={journey} onChange={(e) => onJourneyChange(e.target.value)}>
              <option value="">None — the audience is built from filters</option>
              {JOURNEY_OPTIONS.map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
          </div>
          <div className="f-group">
            <label className="f-label">Batch</label>
            <select className="f-input" value={batch} onChange={(e) => onBatchChange(e.target.value)} disabled={!journey}>
              <option value="">{journey ? 'Every batch' : 'Pick a journey first'}</option>
              {journey ? BATCH_OPTIONS.map((b) => <option key={b}>{b}</option>) : null}
            </select>
          </div>
        </div>
        <div className="f-group" style={{ marginTop: 10 }}>
          <label className="f-label">Milestone offer</label>
          <select className="f-input" value={offer} onChange={(e) => onOfferChange(e.target.value)}>
            <option value="">None — this campaign is not about a milestone</option>
            {MILESTONE_OFFERS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <p className="f-hint">One offer per campaign. Every Milestone progress check in the journey asks about this one.</p>
        </div>
      </div>

      <div className="wiz-section">
        <div className="f-group" style={{ maxWidth: 200, marginBottom: 6 }}>
          <label className="f-label">Control group %</label>
          <input className="f-input" type="number" min={0} max={50} value={controlPct} onChange={(e) => onControlPctChange(Number(e.target.value))} />
        </div>
        <p className="f-hint" style={{ margin: 0 }}>A random slice of the audience, held back at entry so there is a baseline to measure uplift against. They are not counted as entered and never come back into this campaign.</p>
      </div>

      <div className="wiz-section">
        <div className="f-group" style={{ maxWidth: 260, marginBottom: 6 }}>
          <label className="f-label">Customers who finish this journey</label>
          <select className="f-input" value={allowReEntry ? 'allow' : 'dont'} onChange={(e) => onAllowReEntryChange(e.target.value === 'allow')}>
            <option value="dont">Don't allow re-entry</option>
            <option value="allow">Allow re-entry</option>
          </select>
        </div>
        {allowReEntry && (
          <div className="f-row2" style={{ maxWidth: 260 }}>
            <div className="f-group" style={{ marginBottom: 0 }}>
              <label className="f-label">Cool-off</label>
              <input className="f-input" type="number" min={0} value={reEntryCooloffDuration} onChange={(e) => onReEntryCooloffDurationChange(Number(e.target.value))} />
            </div>
            <div className="f-group" style={{ marginBottom: 0 }}>
              <label className="f-label">&nbsp;</label>
              <select className="f-input" value={reEntryCooloffUnit} onChange={(e) => onReEntryCooloffUnitChange(e.target.value as 'days' | 'hours')}>
                <option>days</option>
                <option>hours</option>
              </select>
            </div>
          </div>
        )}
        <p className="f-hint" style={{ margin: allowReEntry ? '6px 0 0' : 0 }}>
          {allowReEntry
            ? '0 means they can re-enter the moment they qualify again.'
            : "Once someone reaches an Exit or Goal Reached, they're done with this campaign for good."}
        </p>
      </div>

      <div className="wiz-section">
        <div className="f-row2">
          <div className="f-group">
            <label className="f-label">Start</label>
            <input className="f-input" type="datetime-local" value={startDate} onChange={(e) => onStartDateChange(e.target.value)} />
          </div>
          <div className="f-group">
            <label className="f-label">End</label>
            <input className="f-input" type="datetime-local" value={endDate} onChange={(e) => onEndDateChange(e.target.value)} />
          </div>
        </div>
        <p className="f-hint" style={{ margin: 0 }}>Leave blank to start as soon as it is submitted.</p>
        <p className="f-hint" style={{ margin: '4px 0 0' }}>At the end date the campaign stops. Anyone still part-way through the journey is stopped with it, and receives no further messages.</p>
      </div>

      <div className="dcb-step-footer">
        <button className="btn secondary" disabled={!name} onClick={onSaveDraft}>
          Save as Draft
        </button>
        <button className="btn primary" onClick={onContinue}>
          Continue to Goal →
        </button>
      </div>
    </div>
  );
}
