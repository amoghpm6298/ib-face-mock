// A Branch asks one question and routes several ways, and it always carries
// a catch-all arm. So the question needs more than two answers. On a yes/no
// attribute the arms can only say "is Yes" and "is No", which leaves the
// catch-all unreachable — a dead path drawn on the canvas. Those questions
// belong on a Condition, which asks exactly that and has no third route.
import { describe, expect, it } from 'vitest';
import { dcFilterOptionGroups, dcIsTwoValued } from '../../src/data/sharedConstants';

const condition = () => dcFilterOptionGroups({ previousMessage: true, transactionAttributes: true });
const branch = () => dcFilterOptionGroups({ previousMessage: true, branch: true });
const flat = (gs: ReturnType<typeof dcFilterOptionGroups>) => gs.flatMap((g) => g.options.map((o) => `${g.group}/${o.field}`));

describe('what a Branch may route on', () => {
  it('offers nothing with only two answers', () => {
    for (const g of branch()) {
      for (const o of g.options) {
        expect({ key: `${g.group}/${o.label}`, twoValued: dcIsTwoValued(o.group, o.field) }).toEqual({
          key: `${g.group}/${o.label}`,
          twoValued: false,
        });
        // No second heuristic here. An earlier version also demanded more
        // than one comparison, which wrongly condemned Smart Tag: it has a
        // single operator, "is any of", and each arm still picks a
        // different set of tags. Two-valued is the rule; the rest follows.
      }
    }
  });

  it('keeps them on a Condition, where Yes and No are the whole answer', () => {
    const onCondition = flat(condition());
    for (const key of ['Account/NPA', 'Account/eSign completed', 'Card/Is Ever Activated', 'Transaction/EMI Eligible']) {
      expect({ key, onCondition: onCondition.includes(key) }).toEqual({ key, onCondition: true });
    }
  });

  // Transaction history stays. Its existence comparison reads as two-valued
  // and an earlier version of this file wrongly excluded it, but a Branch on
  // it shares a window and routes on what the transactions were — under five
  // thousand on one MCC, five to ten on the same, over ten on another.
  it('keeps Transaction history, which is what a Branch is for', () => {
    expect(branch().map((g) => g.group)).toContain('Transactions');
  });

  // "This transaction" is the single transaction that triggered the journey.
  // It only means anything when the entry is a transaction event, nothing
  // checks that, and all six of its attributes are outside Phase 1.
  it('does not offer the single triggering transaction', () => {
    expect(branch().map((g) => g.group)).not.toContain('Transaction');
  });

  it('leaves the questions a Branch is for', () => {
    const onBranch = flat(branch());
    // A select is the canonical Branch, a number routes on bands, and the
    // three own-shape groups each carry several real answers.
    for (const key of ['Card/Card Type', 'Account/Status', 'Account/Current OS amount', 'Milestone/', 'App activity/', 'Previous message/Outcome']) {
      expect({ key, onBranch: onBranch.includes(key) }).toEqual({ key, onBranch: true });
    }
  });
});
