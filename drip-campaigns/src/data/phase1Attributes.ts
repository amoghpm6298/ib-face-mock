// Which targeting attributes are in Phase 1.
//
// The prototype offers roughly seventy; Phase 1 commits to sixteen. The
// rest stay in the picker rather than being deleted — a stakeholder should
// be able to see the whole ambition — but they are labelled, so nobody
// mistakes one for something a campaign can run on today.
//
// Kept as one list rather than a flag on each attribute in
// ELIGIBILITY_META, for two reasons: the scope is then readable in one
// screen and arguable in a review, and changing it is one edit rather than
// fifty scattered ones. This follows what EVENT_CATEGORIES already does
// with `isNew` — label it in the picker, keep it selectable.
//
// Each entry is `subject/attribute`. A trailing slash means the whole group
// is in, because the attribute is chosen on the row rather than from the
// list (Transactions picks a lookback, Milestone picks an offer).

export const DC_PHASE_1_ATTRIBUTES: readonly string[] = [
  'Account/Status',
  'Account/Current OS amount',
  'Account/Utilization',
  'Account/DPD',
  'Account/NPA',
  'Account/Statement generated on',
  'Account/Statement Due Date',
  'Card/Status',
  'Card/Card Type',
  'Card/Is Ever Activated',
  'Rewards/Available points',
  'Rewards/Points expiring by',
  'Transactions/',
  'Milestone/',
  'Previous message/Outcome',
];

export function dcIsPhase1(group: string, field: string): boolean {
  return DC_PHASE_1_ATTRIBUTES.includes(`${group}/${field || ''}`);
}

// What the picker appends to anything outside the cut. Deliberately the
// same shape as EVENT_CATEGORIES' " (New)".
export const DC_LATER_PHASE_SUFFIX = ' (later phase)';
