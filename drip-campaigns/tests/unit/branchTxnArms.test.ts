// A Transaction history Branch shares the window and routes on what the
// transactions were. The use case it exists for:
//
//   in the last 30 days —
//     under ₹5,000 on MCC 5411      -> arm 1
//     ₹5,000 to ₹10,000 on MCC 5411 -> arm 2
//     over ₹10,000 on MCC 5812      -> arm 3
//
// Before this, the amount and the MCC were shared across every arm and each
// arm could only say whether such a transaction existed — two useful routes,
// not three.
import { describe, expect, it } from 'vitest';
import { dcAddFormValid } from '../../src/reducer/defaultConfig';
import { dcDecisionBranchSummary, dcRecomputeLabelMeta } from '../../src/reducer/labelMeta';

const CONFIG = {
  name: 'Spend band',
  what: { group: 'Transactions', field: '' },
  txn: { filters: [], lookbackDuration: 30, lookbackUnit: 'days' as const, existence: 'exists' as const },
  branches: [
    {
      id: 'b1',
      label: 'Small',
      operator: '',
      txnFilters: [
        { attribute: 'Transaction Amount', operator: 'is less than', value: '5000' },
        { attribute: 'MCC', operator: 'is', value: '5411' },
      ],
    },
    {
      id: 'b2',
      label: 'Mid',
      operator: '',
      txnFilters: [
        { attribute: 'Transaction Amount', operator: 'Between', value: '5000', value2: '10000' },
        { attribute: 'MCC', operator: 'is', value: '5411' },
      ],
    },
    {
      id: 'b3',
      label: 'Large',
      operator: '',
      txnFilters: [
        { attribute: 'Transaction Amount', operator: 'is more than', value: '10000' },
        { attribute: 'MCC', operator: 'is', value: '5812' },
      ],
    },
  ],
};

describe('a Transaction history Branch', () => {
  it('passes the submit gate with three arms that differ only in their own conditions', () => {
    expect(dcAddFormValid('DECISION_SPLIT', CONFIG)).toBe(true);
  });

  it('refuses an arm with no conditions of its own', () => {
    const bare = { ...CONFIG, branches: [...CONFIG.branches, { id: 'b4', label: 'Empty', operator: '', txnFilters: [] }] };
    expect(dcAddFormValid('DECISION_SPLIT', bare)).toBe(false);
  });

  it('gives each arm a chip naming its own band, not "exists"', () => {
    const chips = CONFIG.branches.map((b) => dcDecisionBranchSummary(CONFIG as never, b as never));
    expect(chips[0]).toContain('5000');
    expect(chips[0]).toContain('5411');
    expect(chips[1]).toContain('between');
    expect(chips[2]).toContain('5812');
    // Three chips, three different questions — the point of the change.
    expect(new Set(chips).size).toBe(3);
    for (const c of chips) expect(c).not.toBe('exists');
  });

  it('puts the shared window on the node, where it is said once', () => {
    const { label } = dcRecomputeLabelMeta('DECISION_SPLIT', CONFIG, null);
    expect(label).toBe('Transactions in the last 30 days');
  });
});
