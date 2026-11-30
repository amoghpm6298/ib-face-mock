// Sanity-checks the 12 seed campaigns —
// confirms the port didn't silently corrupt anything (every edge's `to`/
// `from` resolves to a real node or null, every node is reachable from
// root, root exists for every non-empty graph).
import { describe, expect, it } from 'vitest';
import { DRIP_CAMPAIGNS } from '../../src/data/seedCampaigns';
import { dcGraphHasOpenBranches } from '../../src/reducer/graphOps';
import { dcFilterSentences, dcFiltersOf } from '../../src/data/filters';

describe('Seed campaign data integrity', () => {
  it('has exactly the 12 real campaigns', () => {
    expect(DRIP_CAMPAIGNS.length).toBe(12);
    expect(DRIP_CAMPAIGNS.map((c) => c.id)).toEqual([
      'DRIP-001', 'DRIP-002', 'DRIP-003', 'DRIP-004', 'DRIP-005', 'DRIP-006',
      'DRIP-007', 'DRIP-008', 'DRIP-009', 'DRIP-010', 'DRIP-011', 'DRIP-012',
    ]);
  });

  // Describes the seeds, deliberately not a constraint on the product. An
  // earlier version of this asserted "one offer per campaign" and refused
  // anything else at submit — but nothing breaks when a campaign asks about
  // two offers, and quibbler's one-MILESTONE-condition refusal turned out to
  // be dead code behind a Temporal version gate. A campaign checking whether
  // someone finished the Quarterly milestone as well as the Monthly one is a
  // fair question, so the gate should not refuse it.
  it('every seeded Milestone check sits in a campaign whose entry scopes the same offer', () => {
    for (const c of DRIP_CAMPAIGNS) {
      const entry = c.root?.rootId ? c.root.nodes[c.root.rootId] : null;
      const scoped = (entry?._config as { scopeOffer?: string } | null)?.scopeOffer || '';
      const offers = new Set(
        Object.values(c.root?.nodes || {})
          .map((n) => (n._config as { milestone?: { benefitId?: string } } | null)?.milestone?.benefitId)
          .filter(Boolean),
      );
      for (const offer of offers) expect({ id: c.id, offer, scoped }).toEqual({ id: c.id, offer, scoped: offer });
    }
  });

  it.each(DRIP_CAMPAIGNS.map((c) => [c.id, c] as const))('%s: every edge resolves to a real node or an open slot', (_id, campaign) => {
    const graph = campaign.root!;
    expect(graph.rootId).toBeTruthy();
    expect(graph.nodes[graph.rootId!]).toBeTruthy();
    graph.edges.forEach((e) => {
      expect(graph.nodes[e.from]).toBeTruthy();
      if (e.to !== null) expect(graph.nodes[e.to]).toBeTruthy();
    });
  });

  it.each(DRIP_CAMPAIGNS.map((c) => [c.id, c] as const))('%s: every node is reachable from root', (_id, campaign) => {
    const graph = campaign.root!;
    const seen = new Set<string>([graph.rootId!]);
    const stack = [graph.rootId!];
    while (stack.length) {
      const cur = stack.pop()!;
      graph.edges.filter((e) => e.from === cur && e.to).forEach((e) => {
        if (!seen.has(e.to!)) {
          seen.add(e.to!);
          stack.push(e.to!);
        }
      });
    }
    expect(seen.size).toBe(Object.keys(graph.nodes).length);
  });

  it('ACTIVE campaigns (DRIP-001, DRIP-002) have no open branches — real completed campaigns', () => {
    const active = DRIP_CAMPAIGNS.filter((c) => c.status === 'ACTIVE');
    expect(active.length).toBeGreaterThan(0);
    active.forEach((c) => {
      expect(dcGraphHasOpenBranches(c.root!)).toBe(false);
    });
  });

  it('DRAFT campaign (DRIP-003, Spend Milestone) has no shared campaign-level Goal — independent checkpoints', () => {
    const draft = DRIP_CAMPAIGNS.find((c) => c.id === 'DRIP-003')!;
    expect(draft.goal).toBeNull();
  });
});

describe('seed campaigns migrate onto filter rows with nothing dropped', () => {
  it('every seeded Condition and Entry reads back as a real sentence', () => {
    const sentences: string[] = [];
    for (const c of DRIP_CAMPAIGNS) {
      if (!c.root) continue;
      for (const n of Object.values(c.root.nodes)) {
        sentences.push(...dcFilterSentences(dcFiltersOf(n.type, n._config)));
      }
    }
    // Nothing renders as an empty or half-built phrase.
    expect(sentences.length).toBeGreaterThan(0);
    for (const s of sentences) {
      expect(s.trim()).not.toBe('');
      expect(s).not.toContain('undefined');
      expect(s).not.toMatch(/\s{2,}/);
    }
    // The invented spend-ladder benefits are gone, so the seeded milestone
    // checks open with their offer cleared and read back as nothing at all
    // until a real offer is picked. Nothing silently remaps onto a new one.
    expect(sentences.join(' | ')).not.toMatch(/Spend ₹/);
    // The seeded previous-message checks are untouched.
    expect(sentences).toContain('Previous message outcome is any of READ');
  });
});
