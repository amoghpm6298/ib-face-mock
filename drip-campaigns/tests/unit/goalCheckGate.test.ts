// A Goal Check that cannot fire.
//
// Converting always takes the account out of the journey, so a Goal Check's
// Yes arm is a path nobody takes. None can be added any more, but a campaign
// saved with one still opens, and reads as though it branches on conversion
// when it does not — which is why this blocks rather than warns.
import { describe, expect, it, beforeEach } from 'vitest';
import type { DripGoal, DripGraph } from '../../src/data/graphTypes';
import { dcResetIdCounters } from '../../src/reducer/idGen';
import { dcConfirmAddNode, dcValidateCampaign, dcRemoveGoalCheck } from '../../src/reducer/campaignReducer';
import { dcDefaultConfig } from '../../src/reducer/defaultConfig';

const GOAL: DripGoal = {
  eventCategory: 'Card Events',
  eventType: 'Virtual card activated',
  conditions: [],
  conversionWindow: { duration: 7, unit: 'days' },
};

function withGoalCheck(goal: DripGoal | null) {
  let g: DripGraph = { nodes: {}, edges: [], rootId: null };
  g = dcConfirmAddNode(g, 'ENTRY_EVENT', { ...dcDefaultConfig('ENTRY_EVENT'), eventCategory: 'Journey Events', eventType: 'Pageload' }, { kind: 'root' }, goal);
  const sendP = { ...dcDefaultConfig('SEND'), name: 'Reminder 1', channel: 'WHATSAPP', account: 'IBL-Karix-Onb', templateId: 'CT-3313' };
  g = dcConfirmAddNode(g, 'SEND', sendP, { kind: 'growLeaf', nodeId: g.rootId! }, goal);
  const slot = g.edges.find((e) => e.to === null)!;
  return dcConfirmAddNode(g, 'GOAL_CHECK', null, { kind: 'edge', edgeId: slot.id }, goal);
}
const messages = (g: DripGraph, goal: DripGoal | null) => dcValidateCampaign(g, goal).map((i) => i.message).join(' | ');

describe('the submit gate', () => {
  beforeEach(() => dcResetIdCounters());

  it('names the step the dead Goal Check follows, so it can be found', () => {
    const out = messages(withGoalCheck(GOAL), GOAL);
    expect(out).toMatch(/The Goal Check after "Reminder 1" can never answer Yes/);
    expect(out).not.toMatch(/turn that off/);
  });

  it('still blocks when a stored goal says exit is off, since nothing can turn it off', () => {
    const off = { ...GOAL, exitOnConversion: false };
    expect(messages(withGoalCheck(off), off)).toMatch(/can never answer Yes/);
  });

  it('says nothing when there is no goal at all', () => {
    expect(messages(withGoalCheck(null), null)).not.toMatch(/can never answer Yes/);
  });

  it('points at the Goal Check itself, so the UI can jump to it', () => {
    const g = withGoalCheck(GOAL);
    const check = Object.values(g.nodes).find((n) => n.type === 'GOAL_CHECK')!;
    const issue = dcValidateCampaign(g, GOAL).find((i) => i.message.includes('can never answer Yes'))!;
    expect(issue.nodeId).toBe(check.id);
  });
});

describe('clearing them from the Goal step', () => {
  beforeEach(() => dcResetIdCounters());

  it('removing a Goal Check keeps whatever was under its No arm', () => {
    let g = withGoalCheck(GOAL);
    const check = Object.values(g.nodes).find((n) => n.type === 'GOAL_CHECK')!;
    const no = g.edges.find((e) => e.from === check.id && e.port === 'no')!;
    g = dcConfirmAddNode(g, 'EXIT', { reason: 'Done' }, { kind: 'edge', edgeId: no.id }, GOAL);
    const exit = Object.values(g.nodes).find((n) => n.type === 'EXIT')!;

    g = dcRemoveGoalCheck(g, check.id);
    expect(Object.values(g.nodes).some((n) => n.type === 'GOAL_CHECK')).toBe(false);
    expect(g.nodes[exit.id]).toBeTruthy();
    // And the campaign it leaves behind is one the gate accepts.
    expect(messages(g, GOAL)).not.toMatch(/can never answer Yes/);
  });
});
