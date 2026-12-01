// One filter row: what, comparison, value. Used by Entry · Audience and
// Condition as a repeatable AND'd list, and by Branch for the single shared
// question its arms route on.
//
// The "what" is one grouped list. Transactions, Milestone, Entry event and
// Previous message are groups in it rather than separate forms, so there is
// no Source control and no Entity control anywhere any more.
import { MultiSelectDropdown } from '../components/MultiSelectDropdown';
import { SearchSelect } from '../components/SearchSelect';
import { ConditionRows, ValueField } from './ConditionRows';
import type { DripFilterRow } from '../data/graphTypes';
import {
  APP_EVENTS,
  MILESTONE_OFFERS,
  PROGRAM_OFFERS,
  appEventById,
  TXN_EXISTS,
  dcComparisonsForFilter,
  dcFilterAttrMeta,
  dcFilterGroupLabel,
  dcFilterOptionGroups,
  deliveryStatusOptionsAll,
  deliveryStatusOptionsForSend,
  CHANNEL_CONFIG_LABELS,
  type PrevStepSend,
  type AttrMeta,
} from '../data/sharedConstants';
import { dcDefaultFilterRow, dcDefaultTxnForRow, dcDetailsForEvent } from '../data/filters';
import { dcIsPhase1, DC_PHASE_1_SUFFIX } from '../data/phase1Attributes';

const SEP = '::';

export interface FilterRowsProps {
  rows: DripFilterRow[];
  onChange: (rows: DripFilterRow[]) => void;
  previousMessage?: boolean;
  previousStepChannel?: PrevStepSend | null;
  atEntry?: boolean;
}

export function WhatSelect({
  group,
  field,
  previousMessage,
  transactionAttributes,
  branch,
  atEntry,
  onPick,
}: {
  group: string;
  field: string;
  previousMessage?: boolean;
  transactionAttributes?: boolean;
  branch?: boolean;
  atEntry?: boolean;
  onPick: (group: string, field: string) => void;
}) {
  const groups = dcFilterOptionGroups({ previousMessage, transactionAttributes, branch, atEntry });
  // App activity stores the chosen EVENT in `field`, but the group list
  // carries a single entry for it, so the select matches on the group alone.
  // Picking the event is a search, on the row.
  const current = group === 'App activity' || group === 'Milestone' ? `${group}${SEP}` : group ? `${group}${SEP}${field}` : '';
  return (
    <select
      value={current}
      onChange={(e) => {
        const [g, f = ''] = e.target.value.split(SEP);
        onPick(g, f);
      }}
    >
      <option value="">What</option>
      {groups.map((g) => (
        <optgroup key={g.group} label={dcFilterGroupLabel(g.group)}>
          {g.options.map((o) => (
            <option key={`${o.group}${SEP}${o.field}`} value={`${o.group}${SEP}${o.field}`}>
              {o.label}
              {dcIsPhase1(o.group, o.field) ? DC_PHASE_1_SUFFIX : ''}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

// The event itself, picked by search, plus whatever details that event
// actually has. Shared by a filter row and by a Branch's single shared
// event, so the two cannot offer different things.
export function AppEventFields({
  field,
  details,
  showDetails = true,
  onChange,
}: {
  field: string;
  details?: Record<string, string>;
  // A Branch picks the event once but sets details per arm, so the shared
  // block hides them.
  showDetails?: boolean;
  onChange: (patch: { field?: string; details?: Record<string, string> }) => void;
}) {
  const event = appEventById(field);
  return (
    <>
      <label className="f-label">Event</label>
      <SearchSelect
        options={APP_EVENTS.map((e) => ({ value: e.id, label: e.label, searchText: e.raw, group: e.category }))}
        value={field}
        placeholder="Search events"
        emptyText="No event matches that."
        // Switching the event drops details the new one does not have.
        onPick={(id) => onChange({ field: id, details: dcDetailsForEvent(id, details) })}
      />
      {showDetails && event?.details?.includes('offer') && (
        <div style={{ marginTop: 10 }}>
          <AppOfferDetail value={details?.offer || ''} onChange={(offer) => onChange({ details: { ...(details || {}), offer } })} />
        </div>
      )}
    </>
  );
}

// The milestone offer itself, picked by search. Fifty-odd offers is well
// past what a dropdown can be scanned for, and the closed field shows the
// offer's name and nothing else.
export function MilestoneOfferField({ field, onPick }: { field: string; onPick: (id: string) => void }) {
  return (
    <>
      <label className="f-label">Offer</label>
      <SearchSelect
        options={MILESTONE_OFFERS.map((o) => ({ value: o.id, label: o.name }))}
        value={field}
        placeholder="Search offers"
        emptyText="No offer matches that."
        onPick={onPick}
      />
    </>
  );
}

// An event's Offer detail. Left empty it means any offer, so the list
// carries an explicit "Any offer" entry rather than leaving blank ambiguous.
export function AppOfferDetail({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <>
      <label className="f-label">Offer</label>
      <SearchSelect
        options={[{ value: '', label: 'Any offer' }, ...PROGRAM_OFFERS.map((o) => ({ value: o.id, label: o.name }))]}
        value={value}
        placeholder="Search offers"
        emptyText="No offer matches that."
        onPick={onChange}
      />
    </>
  );
}

// A unit beside the input, so the row reads the same way the sentence will.
// Points is a word rather than a sign because there is no symbol for it.
const UNIT_ADORNMENT: Record<NonNullable<AttrMeta['unit']>, string> = { rupees: '\u20B9', percent: '%', points: 'pts', days: 'days' };
function UnitAdornment({ unit }: { unit?: AttrMeta['unit'] }) {
  if (!unit) return null;
  return <span style={{ alignSelf: 'center', fontSize: 13, color: 'var(--gray-600)' }}>{UNIT_ADORNMENT[unit]}</span>;
}

export function FilterValue({
  row,
  previousStepChannel,
  hideTxnLookback,
  onPatch,
}: {
  row: DripFilterRow;
  previousStepChannel?: PrevStepSend | null;
  // Branch arms share one lookback and one set of transaction fields, so an
  // arm shows only its direction and the shared parts sit by the "what".
  hideTxnLookback?: boolean;
  onPatch: (patch: Partial<DripFilterRow>) => void;
}) {
  if (row.group === 'Transactions' && hideTxnLookback) return null;
  if (row.group === 'App activity') {
    // A whole number of days the manager types. Nothing fixed.
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', minWidth: 0 }}>
        <span style={{ fontSize: 13, color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>in the last</span>
        <input
          className="f-input"
          type="number"
          min={1}
          step={1}
          style={{ flex: '1 1 52px', minWidth: 0 }}
          value={row.value || ''}
          onChange={(e) => onPatch({ value: e.target.value })}
        />
        <span style={{ fontSize: 13, color: 'var(--gray-600)' }}>days</span>
      </div>
    );
  }
  if (row.group === 'Transactions') {
    const txn = row.txn ?? dcDefaultTxnForRow();
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: 'var(--gray-600)', whiteSpace: 'nowrap' }}>in the last</span>
        <input
          className="f-input"
          type="number"
          min={0}
          step={1}
          style={{ flex: '0 1 80px', minWidth: 0 }}
          value={txn.lookbackDuration}
          onChange={(e) => onPatch({ txn: { ...txn, lookbackDuration: Number(e.target.value) } })}
        />
        <span style={{ fontSize: 13, color: 'var(--gray-600)' }}>days</span>
      </div>
    );
  }
  if (row.group === 'Previous message') {
    const options = previousStepChannel ? deliveryStatusOptionsForSend(previousStepChannel) : deliveryStatusOptionsAll();
    const selected = row.values || [];
    return (
      <MultiSelectDropdown
        options={options}
        selected={selected}
        onToggle={(v) => onPatch({ values: selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v] })}
      />
    );
  }
  if (row.group === 'Milestone') {
    // Progress the manager types. A percent by default, switchable to a
    // rupee amount on the same row — no Completed/Not Completed choice,
    // since "is at least 100%" already says completed.
    const unit = row.valueUnit ?? 'percent';
    const num = (field: 'value' | 'value2', placeholder: string) => (
      <input
        className="f-input"
        type="number"
        min={0}
        // The row's value cell is one grid column, so the number and its
        // unit have to share it without wrapping in the common single-value
        // case. Both shrink rather than pushing the unit onto its own line.
        style={{ flex: '1 1 56px', minWidth: 0 }}
        placeholder={placeholder}
        value={(field === 'value2' ? row.value2 : row.value) || ''}
        onChange={(e) => onPatch({ [field]: e.target.value } as Partial<DripFilterRow>)}
      />
    );
    return (
      <div style={{ display: 'flex', gap: 6, minWidth: 0, flexWrap: 'wrap' }}>
        {row.operator === 'is between' ? (
          <>
            {num('value', 'From')}
            {num('value2', 'To')}
          </>
        ) : (
          num('value', 'Progress')
        )}
        <select className="f-input" style={{ flex: '0 0 58px', minWidth: 0 }} value={unit} onChange={(e) => onPatch({ valueUnit: e.target.value as 'percent' | 'rupees' })}>
          <option value="percent">%</option>
          <option value="rupees">₹</option>
        </select>
      </div>
    );
  }
  const meta = dcFilterAttrMeta(row.group, row.field);
  return (
    <div style={{ display: 'flex', gap: 6, minWidth: 0 }}>
      <ValueField
        cond={{ attribute: row.field, operator: row.operator || '', value: row.value, value2: row.value2, values: row.values }}
        attrMeta={meta}
        onPatch={(patch) => onPatch(patch as Partial<DripFilterRow>)}
        onToggleMulti={(v) => {
          const values = row.values ? [...row.values] : [];
          const i = values.indexOf(v);
          if (i > -1) values.splice(i, 1);
          else values.push(v);
          onPatch({ values, operator: 'is any of' });
        }}
      />
      <UnitAdornment unit={meta?.unit} />
    </div>
  );
}

// The comparison cell. Milestone stores a real operator code and shows a
// lowercased label, so the dropdown reads like the sentence without
// inventing a second vocabulary.
export function FilterComparison({ row, onPatch }: { row: DripFilterRow; onPatch: (patch: Partial<DripFilterRow>) => void }) {
  const options = dcComparisonsForFilter(row.group, row.field).map((l) => ({ value: l, label: l }));
  return (
    <select value={row.operator || ''} onChange={(e) => onPatch({ operator: e.target.value, value: '', value2: '' })}>
      <option value="">Comparison</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// Eligibility is an OR of ANDs: "(cond1 and cond2) or (cond3)". Each group
// is an ordinary AND'd list — the same FilterRows every surface already
// uses — and the groups are OR'd between. Two levels only, which is what
// the real nudge screen offers and as deep as anyone can read at a glance.
export function FilterGroups({
  groups,
  onChange,
  previousMessage,
  previousStepChannel,
  atEntry,
}: {
  groups: DripFilterRow[][];
  onChange: (groups: DripFilterRow[][]) => void;
  previousMessage?: boolean;
  previousStepChannel?: PrevStepSend | null;
  atEntry?: boolean;
}) {
  // Always show one group to type into, even before anything is added.
  const shown = groups.length ? groups : [[]];
  const setGroup = (i: number, rows: DripFilterRow[]) => onChange(shown.map((g, idx) => (idx === i ? rows : g)));
  // Removing the last condition of an extra group removes the group too —
  // an empty alternative is not a question, and leaving it would read as
  // "or anyone".
  const dropEmpty = (i: number, rows: DripFilterRow[]) =>
    rows.length === 0 && shown.length > 1 ? onChange(shown.filter((_, idx) => idx !== i)) : setGroup(i, rows);

  return (
    <>
      {shown.map((rows, i) => (
        <div key={i}>
          {i > 0 && (
            <div className="filter-or">
              <span>OR</span>
            </div>
          )}
          <div className="filter-group">
            <FilterRows
              rows={rows}
              onChange={(next) => dropEmpty(i, next)}
              previousMessage={previousMessage}
              previousStepChannel={previousStepChannel}
              atEntry={atEntry}
              inGroup
            />
            {rows.length > 1 && <p className="f-hint" style={{ margin: '6px 0 0' }}>A customer must match all of them.</p>}
          </div>
        </div>
      ))}
      <div className="add-link" onClick={() => onChange([...shown, []])}>
        + Add OR group
      </div>
      {shown.length > 1 && (
        <p className="f-hint" style={{ margin: '4px 0 0' }}>A customer qualifies by matching any one group.</p>
      )}
    </>
  );
}

export function FilterRows({ rows, onChange, previousMessage, previousStepChannel, atEntry, inGroup }: FilterRowsProps & { inGroup?: boolean }) {
  const setRow = (i: number, patch: Partial<DripFilterRow>) => onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const removeRow = (i: number) => onChange(rows.filter((_, idx) => idx !== i));
  const addRow = () => onChange([...rows, dcDefaultFilterRow()]);

  const pickWhat = (i: number, group: string, field: string) => {
    // Everything below the "what" belongs to the old question, so it is
    // cleared rather than carried into a filter that means something else.
    const next: DripFilterRow = { group, field, operator: '' };
    if (group === 'Transactions') {
      next.operator = TXN_EXISTS;
      next.txn = dcDefaultTxnForRow();
    } else if (group === 'Milestone') {
      next.valueUnit = 'percent';
      next.field = '';
    } else if (group === 'App activity') {
      next.operator = 'happened';
      next.value = '7';
      next.details = {};
    } else {
      // A comparison with exactly one real choice is filled in rather than
      // asked for, the same precedent multiSelect's "is any of" already set.
      // Done here, on the pick, rather than during render.
      const only = dcComparisonsForFilter(group, field);
      if (only.length === 1) next.operator = only[0];
    }
    onChange(rows.map((r, idx) => (idx === i ? next : r)));
  };

  return (
    <>
      {rows.map((row, i) => (
        <div key={i}>
          <div className="cond-row">
            <WhatSelect group={row.group} field={row.field} previousMessage={previousMessage} atEntry={atEntry} onPick={(g, f) => pickWhat(i, g, f)} />
            <FilterComparison row={row} onPatch={(patch) => setRow(i, patch)} />
            <FilterValue row={row} previousStepChannel={previousStepChannel} onPatch={(patch) => setRow(i, patch)} />
            <div className="cond-remove" onClick={() => removeRow(i)}>
              ✕
            </div>
          </div>
          {row.group === 'Milestone' && (
            // The offer sits under the row it belongs to, like the app
            // event does. The comparison and the typed threshold stay on
            // the row itself.
            <div style={{ margin: '0 0 10px 12px', paddingLeft: 12, borderLeft: '2px solid var(--gray-200)' }}>
              <MilestoneOfferField field={row.field} onPick={(id) => setRow(i, { field: id })} />
            </div>
          )}
          {row.group === 'App activity' && (
            // The event and its details sit under the row they belong to,
            // the same place a Transactions row keeps its fields.
            <div style={{ margin: '0 0 10px 12px', paddingLeft: 12, borderLeft: '2px solid var(--gray-200)' }}>
              <AppEventFields field={row.field} details={row.details} onChange={(patch) => setRow(i, patch)} />
            </div>
          )}
          {row.group === 'Transactions' && (
            // The transaction fields themselves, which scope what counts as
            // a matching transaction. Kept under the row they belong to.
            <div style={{ margin: '0 0 10px 12px', paddingLeft: 12, borderLeft: '2px solid var(--gray-200)' }}>
              <ConditionRows
                conditions={(row.txn ?? dcDefaultTxnForRow()).filters}
                entity="Transaction"
                onChange={(filters) => setRow(i, { txn: { ...(row.txn ?? dcDefaultTxnForRow()), filters } })}
              />
            </div>
          )}
        </div>
      ))}
      <div className="add-link" onClick={addRow}>
        + Add filter
      </div>
      {rows.length > 1 && !inGroup && <p className="f-hint" style={{ margin: '4px 0 0' }}>A customer must match all of them.</p>}
      {previousMessage && previousStepChannel && (
        <p className="f-hint" style={{ margin: '4px 0 0' }}>
          Previous message reads{' '}
          {CHANNEL_CONFIG_LABELS[previousStepChannel.channel]}
          {previousStepChannel.fallbackChannel ? ` and its ${CHANNEL_CONFIG_LABELS[previousStepChannel.fallbackChannel]} fallback` : ''}.
        </p>
      )}
    </>
  );
}
