// Which targeting attributes are in Phase 1.
//
// The prototype offers roughly seventy; Phase 1 commits to seventeen. The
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
  // On the entry step only — see dcFilterOptionGroups. Account rather than
  // Card, because a run is per account.
  'Account/Smart Tag',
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

// What the picker appends to the attributes that ARE in the cut.
//
// Tagged the minority on purpose: sixteen labels read as a shortlist,
// fifty-five read as noise. It inverts EVENT_CATEGORIES' " (New)", which
// marks what is NOT built — but that marks two of five, and here the
// proportions are the other way round.
export const DC_PHASE_1_SUFFIX = ' (Phase 1)';
