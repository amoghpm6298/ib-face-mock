// The Phase-1 cut, pinned. Not a constraint on the product — the picker
// still offers everything — but the scope is a decision someone argued
// over, so it should not drift without a test turning red.
import { describe, expect, it } from 'vitest';
import { DC_PHASE_1_ATTRIBUTES, dcIsPhase1 } from '../../src/data/phase1Attributes';
import { dcFilterOptionGroups, dcFilterAttrMeta } from '../../src/data/sharedConstants';

describe('the Phase-1 attribute cut', () => {
  // Sixteen entries in the picker, seventeen attributes in the PRD: the
  // Transactions row offers both a count and a value over the same window.
  it('is these sixteen entries, and no others', () => {
    expect([...DC_PHASE_1_ATTRIBUTES].sort()).toEqual(
      [
        'Account/Current OS amount',
        'Account/DPD',
        'Account/NPA',
        'Account/Smart Tag',
        'Account/Statement Due Date',
        'Account/Statement generated on',
        'Account/Status',
        'Account/Utilization',
        'Card/Card Type',
        'Card/Is Ever Activated',
        'Card/Status',
        'Milestone/',
        'Previous message/Outcome',
        'Rewards/Available points',
        'Rewards/Points expiring by',
        'Transactions/',
      ].sort(),
    );
  });

  // A name that no longer exists in the picker would silently stop being in
  // scope, which is the one way this list can rot without anyone noticing.
  it('names only attributes the picker actually offers', () => {
    // On the entry step or later in the journey — Smart Tag is entry only,
    // Previous message is never at entry.
    const offered = new Set(
      [
        ...dcFilterOptionGroups({ atEntry: true }),
        ...dcFilterOptionGroups({ previousMessage: true, transactionAttributes: true }),
      ].flatMap((g) => g.options.map((o) => `${g.group}/${o.field}`)),
    );
    for (const key of DC_PHASE_1_ATTRIBUTES) expect({ key, offered: offered.has(key) }).toEqual({ key, offered: true });
  });

  it('every plain attribute it names resolves to real metadata', () => {
    // Three groups carry their own shape rather than an ELIGIBILITY_META
    // entry: Transactions is a lookback, Milestone is an offer plus a
    // threshold, and Previous message is a delivery outcome. The rest are
    // ordinary attribute lookups and must resolve.
    const OWN_SHAPE = ['Transactions', 'Milestone', 'Previous message'];
    for (const key of DC_PHASE_1_ATTRIBUTES) {
      const [group, field] = key.split('/');
      if (!field || OWN_SHAPE.includes(group)) continue;
      expect({ key, meta: !!dcFilterAttrMeta(group, field) }).toEqual({ key, meta: true });
    }
  });

  it('leaves the rest of the picker in place, unlabelled rather than removed', () => {
    const all = dcFilterOptionGroups({ previousMessage: true, transactionAttributes: true }).flatMap((g) =>
      g.options.map((o) => ({ group: g.group, field: o.field })),
    );
    const outside = all.filter((o) => !dcIsPhase1(o.group, o.field));
    // The point of the cut: most of what the prototype offers is not in it.
    expect(all.length).toBeGreaterThan(50);
    expect(outside.length).toBeGreaterThan(all.length / 2);
  });
});
