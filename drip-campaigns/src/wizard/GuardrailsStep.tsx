// Step 4 of 5 — exclusion lists, checked continuously at every node
// (unlike Re-entry on Basic Details, which is a one-time gate checked
// only at entry). Deliberately its own step, after Builder: these apply
// to a journey that already exists, and belong in what gets reviewed
// before submission. Kept to the two lists actually named — DNC and NPA
// — not a larger invented taxonomy (opt-outs stay always-on, mentioned
// on Basic Details, not configurable here).
import { ChipPicker } from '../components/ChipPicker';
import type { DripQuietHours } from '../data/graphTypes';
import { dcQuietWindowSentence } from '../data/quietHours';

// DNC only in Phase 1. The NPA exclusion list comes later, so it is named
// here rather than offered — a chip you can turn on that nothing enforces
// is worse than a line saying it is not here yet.
//
// Not to be confused with the NPA *attribute*, which is in Phase 1: that
// asks whether an account is non-performing, so a collections campaign can
// target one deliberately. This list would exclude them from every step.
const GUARDRAIL_OPTIONS = ['Do Not Contact (DNC)'] as const;

export function GuardrailsStep({
  dnc,
  onDncChange,
  quietHours,
  onQuietHoursChange,
  conversionCheck,
  onSaveDraft,
  onContinue,
}: {
  dnc: boolean;
  onDncChange: (v: boolean) => void;
  quietHours: DripQuietHours;
  onQuietHoursChange: (v: DripQuietHours) => void;
  // Owned by the Goal step; listed here because this is where someone asks
  // "what can stop a message going out?". Three states, not two: a campaign
  // with no goal has nothing to count as a conversion, which is a different
  // sentence from one that counts them and carries on messaging anyway.
  conversionCheck: 'on' | 'off' | 'noGoal';
  onSaveDraft: () => void;
  onContinue: () => void;
}) {
  const selected = dnc ? ['Do Not Contact (DNC)'] : [];
  function onToggle(value: string) {
    if (value === 'Do Not Contact (DNC)') onDncChange(!dnc);
  }

  return (
    <div className="dcb-mid-inner">
      <h1 className="wiz-heading">Who should this campaign never reach?</h1>
      <p className="wiz-sub">This is checked at every step, not just entry. A match skips the rest of the journey.</p>

      <div className="wiz-section">
        <div className="wiz-group-label">Exclusion Lists</div>
        <ChipPicker options={[...GUARDRAIL_OPTIONS]} selected={selected} onToggle={onToggle} />
        <p className="f-hint" style={{ margin: '10px 0 0' }}>On by default. Turn it off only if this campaign is meant to reach people on the list.</p>
        <p className="f-hint" style={{ margin: '6px 0 0' }}>
          An NPA exclusion list comes later. Until then a campaign that must avoid non-performing accounts excludes them with an NPA filter on
          the entry step, which is checked at entry rather than at every step.
        </p>
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Quiet Hours</div>
        {/* One control, the same one event-based nudges ships. The window
            itself is platform-wide and nothing in the product sets it, so it
            is stated rather than offered — a time picker here would write a
            value the engine never reads. */}
        <p className="f-hint" style={{ margin: '0 0 12px' }}>
          {dcQuietWindowSentence()} TRAI allows promotional messages between 9am and 9pm, so this applies to every campaign and
          cannot be turned off.
        </p>
        <div className="f-group">
          <label className="f-label">A message that comes due during quiet hours</label>
          <select
            className="f-input"
            value={quietHours.handling}
            onChange={(e) => onQuietHoursChange({ handling: e.target.value as DripQuietHours['handling'] })}
          >
            <option value="defer">Queue to the next slot</option>
            <option value="drop">Drop the message</option>
          </select>
          <p className="f-hint">
            Queueing keeps the message but delivers it late. Dropping keeps the timing honest but the customer never gets that one.
            The journey carries on either way.
          </p>
        </div>
      </div>

      <div className="wiz-section">
        <div className="wiz-group-label">Checked before every message</div>
        {/* Read-only on purpose. Four separate settings decide whether a
            given message actually goes out, and they live on three different
            steps — so the one place that answers "what can stop this send?"
            is here, listing them rather than owning them. */}
        <div className="bd-row">
          <div className="sp-row-key">Has the customer converted?</div>
          <div>
            {conversionCheck === 'on'
              ? 'They stop receiving messages. Set on the Goal step.'
              : conversionCheck === 'off'
                ? 'Not checked — this campaign keeps messaging after they convert.'
                : 'No goal is set, so nothing counts as a conversion.'}
          </div>
        </div>
        <div className="bd-row">
          <div className="sp-row-key">Exclusion lists</div>
          <div>{dnc ? 'DNC. Set above.' : 'None applied.'}</div>
        </div>
        <div className="bd-row">
          <div className="sp-row-key">Opt-outs</div>
          <div>Always checked. Not configurable.</div>
        </div>
        <div className="bd-row">
          <div className="sp-row-key">Quiet hours</div>
          <div>{quietHours.handling === 'drop' ? 'Applied. A message due inside the window is dropped.' : 'Applied. A message due inside the window is queued.'}</div>
        </div>
      </div>

      <div className="dcb-step-footer">
        <button className="btn secondary" onClick={onSaveDraft}>
          Save as Draft
        </button>
        <button className="btn primary" onClick={onContinue}>
          Continue to Review →
        </button>
      </div>
    </div>
  );
}
