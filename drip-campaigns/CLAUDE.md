# drip-campaigns — Journey Builder React port

Source of truth for this specific React app (`ib-face-mock/drip-campaigns`),
the React/Vite port of the original plain-HTML Drip Campaigns prototype that
still lives in `journeysnudgesemi`. That folder's own `CLAUDE.md` documents
the *original* prototype's history — this file documents the port's own,
separate history going forward. Early phase work (Phase 0 data/reducer port
through Phase 5 cutover, the Phase 2 visual-design-system pass, the 3→4-step
wizard rebuild) is in the git log as its own commits; this file picks up
from the round below.

## 2026-10-08 — Channel Failover merge, canvas node-design refinement (P0/P1/P2), 4-step rail, width tuning, goal-check bug fix

A long, iterative round driven by direct screenshot feedback, several
distinct pieces:

**Channel Failover folded into Send.** It used to be its own chained node
type (`CHANNEL_FAILOVER`) — now it's an optional `fallbackChannel` on
`SEND` itself (same send, not a separate step), removed from `DcNodeType`
entirely. The Send card shows the primary channel's icon plus, only when a
fallback is configured, the fallback channel's own icon in the same row
(tooltips: `"{channel} · Primary channel"` / `"{channel} · Fallback if
{primary} delivery fails"`) — no channel name as text anywhere on the card.
Migrated the 2 real seed instances by folding one into its preceding Send's
`fallbackChannel` and removing the other as purely redundant with the plain
Send already next to it.

**Canvas node-design refinement — the big one.** Established and applied a
hard rule: *the canvas is an execution map, not a configuration database*.
Every field on every node type was classified P0 (essential, canvas)/P1
(useful, canvas if it genuinely helps)/P2 (config detail, drawer-only), and
the canvas was stripped down to match:
- Entry·Audience: recurrence only (nothing if not repeating) — entity +
  conditions dropped.
- Entry·Event: event category only — conditions dropped.
- Send: step name, template name (own icon, no "Template:" prefix, dropped
  if identical to the step name), timing (clock icon, 12-hour "11:00 AM"
  for absolute / "X days after {anchor}" for relative — no more bare
  ambiguous "11:00"), fallback as its own separated row — account dropped
  entirely.
- Wait for Event: resized `compact → standard`; timeout only, category +
  conditions dropped.
- Condition: kept as-is after an explicit correction — a single *simple*
  condition still gets a real human-readable summary ("Status = Active?"),
  only 2+/complex conditions collapse to "Custom condition" + count. Never
  renders raw operators/values regardless of count; height stays bounded
  (1 condition and 5 conditions render at the same height).
- System-generated badge and Goal Check's "Remove goal check" action:
  de-emphasized from filled colored pills to plain colored text, no
  background — still full-strength color (not disabled-looking), just not
  shouting.
- Reused-node badge: "Reused in N places" → compact "↗ N" + tooltip.

**Top-right is reserved exclusively for the hover remove "✕."** Previously
Entry's START badge and Send's fallback icon were both pushed to the card's
right edge via `margin-left:auto`, which visibly collided with the hover
remove button on short labels (e.g. "ENTRY · EVENT"). Fixed at the shared
card component level, not per-node: all content now flows left-aligned/
inline, and any card that can show the remove action reserves a small fixed
gutter in its identity row at all times (`.dc-node-card.has-remove
.dc-node-type { padding-right: 16px }`) so nothing can ever land under it,
hover or not.

**Node width.** All node types already shared one `DC_CARD_W` constant feeding
dagre (compact/standard only ever differed by padding/min-height) — went
186px (too narrow, routinely truncated) → 440px (too wide, canvas felt
sparse) → **400px**, the final value, picked by visually validating a dense
real campaign at each step.

**Creation-flow rail.** Replaced the single-row horizontal breadcrumb with a
persistent left rail (modeled directly on this product's own Nudges/Batch/
Incentive wizards) across all 4 steps, Builder included: Back link → title
(folded "New/Edit Campaign" into the one group label, dropped the separate
line that was duplicating it) → numbered-circle stepper with a connecting
line, filled-blue circle + white checkmark when done. Added a 4th step,
**Review**, after Builder — a plain read-back (Campaign/Scope/Experimentation/
Schedule/Goal/Journey) with Save as Draft/Submit for Approval, which moved
here from Builder's old header. Footer CTAs on Basic Details/Goal/Review are
sticky to the viewport bottom and right-aligned. Removed "Skip to Builder";
"Continue to Goal" is now always enabled (not gated on a filled-in name).
Goal's own intentional empty-state gate ("Define a goal" button before the
form appears) was removed too — the form is always there now, leaving Event
Type unset still means no goal, same semantics as before.

**Real bug fix, not cosmetic:** Wait for Event's auto-insert used to wire
its Yes branch straight to a "Goal Reached" node for any *unambiguous*
event (no promoted status attribute, e.g. `Transaction`, `Card Activated`)
— unconditionally, even with **no campaign Goal defined at all**. Surfaced
by the user directly asking "have not defined a goal but how is this
showing Goal Reached?" on a real screenshot. Fixed to require the same
symmetry the sibling status-attribute branch already had: only wire to Goal
Reached when a real Goal is defined *and* it's specifically this event;
otherwise the Yes branch stays open, same as every other "don't guess" case
in that function.

Verified throughout: `tsc --noEmit` clean, unit tests (73 → 75 after the
goal-check regression coverage), e2e tests (26/26 throughout, several
selector/flow updates for the removed Skip-to-Builder and the renamed
fallback DOM classes), clean production build, and real Playwright
screenshot verification at every step (not just test-suite green) — this
whole round was driven by the user reviewing actual rendered screenshots,
not spec compliance alone.

## 2026-10-08 (cont'd) — Re-entry + Guardrails, Basic Details IA cleanup, copy density pass

**Re-entry**, on Basic Details: a one-time gate, distinct from Guardrails
below — checked only when a customer finishes the journey (reaches Exit or
Goal Reached), not on every node. Modeled as `allowReEntry: boolean` +
`reEntryCooloffDuration`/`reEntryCooloffUnit` on `DripCampaign`, reusing
Pause's own `duration`+`unit` shape. Off by default; cool-off of 0 means
immediate re-entry once enabled.

**Guardrails**, a new 5th step (Builder → Guardrails → Review): DNC and NPA
exclusion lists, modeled as `guardrails: { dnc: boolean; npa: boolean }`,
both on by default. Checked continuously at every node — the opposite
execution model from Re-entry's one-time gate, which is why they're two
separate concepts rather than one "exclusions" section. Campaign-priority
/ cross-campaign arbitration (drop a lower-priority campaign when a
customer qualifies for two at once) was discussed and deliberately pushed
to backlog — it needs a cross-campaign evaluation engine this app doesn't
have; per-campaign config can't honestly solve it.

**Basic Details Issuer/Program redesign**, iterated twice in one session
before landing: first pass moved Program(s) to a closed-by-default
`MultiSelectDropdown` (reusing the component already built for Conditions'
multi-select attributes); the user then pointed at a screenshot of the
Nudges wizard's own Issuer/Program layout and asked for that instead —
Issuer dropdown → new **"Apply to all current and future programs"**
toggle (`applyToAllPrograms: boolean` on `DripCampaign`, ported
`.toggle-row`/`.toggle` CSS from the Nudges prototype) → Program as
inline toggle chips (reverted to `ChipPicker`), dimmed and showing "All
programs selected" once the toggle is on. Also removed every
`wiz-group-label` section heading on Basic Details ("Campaign Details",
"Scope", "Experimentation", "Re-entry", "Schedule") per direct request —
fields now flow directly, grouped only by spacing.

**Removed a redundant "Clear Goal" link** on the Goal step — the adjacent
Event Type dropdown already has a "No goal — leave unset" option that
does the same thing; a second control for the same action was pointless
UX clutter, caught by direct user review.

**Copy density pass, app-wide**: several hint/sub-text strings across
Basic Details, Goal Definition, Conditions, Guardrails, and the node
config forms (Pause, Send fallback, Decision/Random Split, mid-chain
insert) were long em-dash-joined compound sentences — flagged directly
("these are v dense copies"). Rewritten throughout as short, complete
sentences with no em-dash joins. This is now a standing rule for all
future copy in this app, not just a one-time cleanup.

Verified: `tsc --noEmit` clean, unit tests (75/75 throughout), e2e tests
(26/26 — 2 of them needed a `Continue to Guardrails` click inserted ahead
of their existing `Continue to Review` click, since Guardrails now sits
between Builder and Review), clean production build, and Playwright
screenshot verification of every visual change (toggle on/off states,
chip selection, dimmed Program picker).

## 2026-10-08 (cont'd) — Condition/Branch gap fixes; re-entry + repeating-audience spec

A pass driven by a built node-reference doc (an Artifact — every node's
config fields, dropdown values, and outputs, read directly off
`defaultConfig.ts`/`nodeMeta.ts`/`sharedConstants.ts`) surfacing real
gaps once everything was written down in one place:

**Condition (SPLIT) now actually validates.** It previously had no entry
in `dcAddFormValid` at all — you could save a Yes/No fork that checked
nothing (no outcome picked, zero conditions). Now requires a real
`outcome`, 1+ `customConditions`, or (new) a defined campaign Goal,
depending on source.

**Condition gained a 4th source: "Goal."** Previously there was no way
to manually check "has this customer achieved the campaign goal?"
anywhere except via the auto-generated, non-removable-content
`GOAL_CHECK` node that only ever appears right after a Send/Pause.
Picking "Goal" as a Condition's source checks the same thing manually,
anywhere in the graph, blocked if no campaign Goal is defined yet.

**Branch (DECISION_SPLIT) now properly supports multiSelect/smartTag/list
attributes.** Its own per-branch value field was a separate, incomplete
implementation that silently fell through to a plain text input for
those types (e.g. "Engagement Tier"), while Condition's equivalent
(`ConditionRows.tsx`'s `ValueField`, now exported) handled them properly
via a real checkbox picker. Branch now reuses that same component, plus
the matching "Any of" operator auto-fill multiSelect needs. The
`dcAddFormValid` check for Branch was also fixed to recognize a
multiSelect branch's `values[]` as a filled-in value, not just `value`
(it previously always rejected multiSelect branches as incomplete).

**"Previous step outcome" now accounts for a Send's fallback channel.**
Previously it only ever looked at the primary channel
(`previousStepChannel` in `DripBuilder.tsx` returned a bare `Channel`),
even though a fallback channel could be the one that actually delivered.
Now carries both (`PrevStepSend = { channel, fallbackChannel }` in
`sharedConstants.ts`), and `deliveryStatusOptionsForSend` merges both
channels' delivery-status vocabularies — the field label reads e.g.
"(WhatsApp + SMS fallback)" when one's configured.

Verified: `tsc --noEmit` clean, unit tests (75/75), e2e tests (26/26),
clean production build, and live Playwright verification of all four
fixes (disabled/enabled Add Step states, the merged-channel outcome
label, the Goal source's info text, and a real checkbox picker for
Engagement Tier on a Branch).

**Re-entry × repeating Entry · Audience — the combined eligibility rule
(spec only, nothing to implement — this app has no execution engine):**
these are two independent flags (`repeat` on Entry · Audience; `allowReEntry`
+ cool-off on the campaign) with no code connecting them, which is a real
gap the moment a real backend executes this. The agreed rule, for any
audience pull (first run or a scheduled repeat): a customer is eligible
to enter if (1) they currently match the entry's entity + conditions,
**and** (2) they have no currently-active, unfinished run of this same
campaign — this part is a hard rule, not configurable, regardless of
Re-entry's setting, since nothing should ever double-enter someone who's
mid-journey — **and** (3) either they've never been through this
campaign before, or their last run finished (reached Exit or Goal
Reached) **and** `allowReEntry` is true **and** at least the cool-off
duration has passed since that finish. Rule 2 and rule 3 are both
needed: rule 2 alone doesn't cover someone who's already finished and
rule 3 alone doesn't stop a parallel duplicate entry for someone still
running.

## 2026-10-09 — Four-campaign gap analysis; multi-outcome matching; Goal Check live sync

Driven by a formal spec evaluating whether the existing node system could
represent four real campaigns (Activation, Budget Optimisation, Dormant
Reactivation, Spend Milestone) without expanding the node taxonomy.

**Gap analysis first, per the spec's own Step 1.** Most of the four
campaigns turned out to already be buildable with existing nodes —
notably, every Spend Milestone condition example (spend progress < 80%,
between 0–20%, engagement = E or HE, combined with AND) maps directly
onto two attributes that already existed — `Milestone Progress %`
(number, Between) and `Engagement Tier` (multiSelect, "Any of") — with
zero code changes required. Two real gaps were found and fixed (below);
a third was confirmed as a genuine, unbuilt capability and documented
rather than built, per explicit instruction not to introduce new
snapshotting/attribute-storage infrastructure in this pass.

**Fix 1 — "Previous step outcome" now matches a set of statuses, not
one.** Both Condition and Branch previously only let you pick a single
exact delivery status (`outcome: string` / per-branch `value: string`).
Budget Optimisation's "Email was not delivered" needs several distinct
statuses (NOT_DELIVERED, HARD_BOUNCE, SPAM, SUPPRESSED...) to count as
one match — impossible before this fix. Both now use a real multiSelect
(`outcomes: string[]` on Condition, `values: string[]` per branch on
Decision Split, both reusing `MultiSelectDropdown`), with "any selected
status qualifies" semantics. Back-compat preserved via a new
`dcSelectedMulti(single, multi)` helper in `labelMeta.ts` — an old saved
journey with only the singular `outcome`/`value` field is read as a
1-item set, so nothing breaks on reload (verified directly: the two seed
campaigns with `"outcome": "READ"` still work unmodified). Canvas labels
collapse multi-outcome selections to "N outcomes" the same way multi-
condition Splits already collapse to "Custom condition" + count.

**Fix 2 — Goal Check no longer goes stale when the campaign Goal is
edited.** Previously a Goal Check's displayed question was set once at
node-creation time and never recomputed — editing the Goal afterward
left every existing Goal Check showing the old question. `goal` is now
threaded all the way into canvas rendering (`ToFlowOptions.goal` in
`toFlowElements.ts`, through `DripCanvas`, `BuilderStep`, and both
read-only view paths — `DripView.tsx` and `DripAnalytics.tsx`), and a
Goal Check's label is always recomputed live from it
(`dcGoalLabel(opts.goal) + '?'`), never read from the node's own stored
label. One source of truth for "what is the goal," not two — verified
live: changing the Goal from Pageload to Button Click updated an
already-built Goal Check's label on canvas with no node edit at all, and
the same applies when reopening an already-saved campaign. Goal
Reached's own `reason` text is deliberately NOT part of this — it's a
one-time editable default (same pattern as Exit), not a live display,
unaffected by this change.

**Documented, not built — entry-time snapshot vs. live-at-evaluation
attribute values.** No field anywhere distinguishes whether a condition
should read an attribute's value as it was at journey entry versus its
live value when the condition runs (Spend Milestone needs exactly this:
engagement fixed at entry, spend progress re-checked at Day 10/15/20/25).
Real gap, left undocumented nowhere — now written up as a known
limitation in the Node Reference, not implemented, since building it
would mean inventing snapshotting infrastructure this app doesn't have
and was explicitly told not to add.

**Documented, not assumed — two attribute-mapping questions this
codebase cannot answer on its own.** `ELIGIBILITY_META` (the only
definition of `Milestone Progress %` and `Engagement Tier` anywhere in
this repo) carries just a name, UI input type, and options — no
computation logic or data dictionary backs "progress toward the
milestone, as a %" or "classified from the previous month's spend."
Likewise nothing ties `Engagement Tier = Dormant` / `Account Status =
Dormant` to "hasn't transacted in 3+ months," and there's no "time since
last transaction" attribute to express that directly. Both flagged
explicitly in the Node Reference as unverified assumptions rather than
silently treated as confirmed — this app has no backend to check them
against.

Verified throughout: `tsc --noEmit` clean, unit tests (75/75), e2e tests
(26/26, unchanged — no existing coverage touched this), clean production
build, and live Playwright verification of both fixes (multi-outcome
picker selecting HARD_BOUNCE + SOFT_BOUNCE → canvas shows "Previous
step: 2 outcomes?"; Goal Check's label updating live after a Goal edit).
Node Reference artifact updated to reflect all of the above, including a
new "Known limitations" section.

## 2026-10-09 — Transaction history condition (the proposed capability, now built)

Implemented the "Transaction history" condition source the Node Reference
had been documenting as a proposed capability — the gap blocking both
halves of Dormant Reactivation (entry eligibility and the post-entry
Goal). Builder-only, same honesty scope as everything else here: this
lets someone accurately express "no/any qualifying transaction in the
last N days," it does not make the builder evaluate real transaction
history — nothing here runs.

**New shared type**, `DripTxnHistoryCriteria` in `graphTypes.ts` —
`{ filters: DripGoalCondition[]; lookbackDuration: number; lookbackUnit:
'days'|'hours'; existence: 'exists'|'none' }` — one shape, two entry
points, so neither can drift from the other.

**New shared component**, `TxnHistoryFields.tsx` — reuses the existing
`ConditionRows` against the `Transaction` entity (no duplicate filter
builder), a duration+unit pair matching Pause's own shape, and an
explicit two-option existence select ("At least one matching transaction
exists" / "No matching transaction exists" — never a vague label).

**Condition (SPLIT)**: new `customSource` option "Transaction history",
binary like every other Condition source — deliberately not added to
Branch, which is N-way. Canvas label follows the same collapse
convention as every other Condition source: 0-1 filters stay readable
("A transaction (Transaction Status any of APPROVED) in 14 days?"), 2+
collapse to a count ("...matching 2 filters...").

**Entry · Audience**: new optional "Also require transaction history"
toggle-row block, below the existing entity/condition fields, off by
default. AND'd with the existing conditions, not a replacement — the
toggle's own hint text states this explicitly. Existing entity/condition
behavior is completely untouched when the toggle is off.

**Validation**: lookback duration > 0 is the only requirement — filters
are optional (0 filters is a meaningful "any transaction at all, in this
window" question on its own). Entry · Audience's block is only validated
once its toggle is on, mirroring Condition's own optional sources.

**Backward compatibility**: every old saved campaign simply lacks
`txnHistory`/`txnHistoryEnabled` on its nodes' `_config` — both call
sites default defensively (`p.txnHistory ?? dcDefaultTxnHistory()`), and
Entry · Audience's validity check short-circuits on the absent/falsy
`txnHistoryEnabled` flag. No migration needed, same pattern used for
every other optional field added this session (Re-entry, Guardrails,
Goal source, multi-outcome matching).

Verified: `tsc --noEmit` clean, unit tests (82/82, 7 new — source
selection, both existence modes, 1-filter/2+-filter label collapsing,
lookback validation on both entry points, and the explicit backward-
compat case of a config object missing the field entirely), e2e tests
(28/28, 2 new — the full Condition flow through to a real Yes/No canvas
fork, and Entry · Audience's independent toggle + save/reopen
persistence round-trip), clean production build, and live Playwright
screenshots of both UI surfaces.

**Not done, deliberately**: no backend query, event subscription,
polling, transaction ingestion, or runtime suppression of future sends —
none of that exists in this app and none was added. The lookback window
and qualifying-transaction definition remain business decisions, now
genuinely configurable per campaign rather than blocked on a missing
UI capability.

## 2026-10-09 (cont'd) — ConditionsSection hides for unsupported event categories; Journey/Offer Events narrowing gap confirmed against the original prototype

Flagged directly off a real screenshot: Goal Definition (and Entry ·
Event / Wait for Event) showed a dead-end "Conditions (optional)" label
plus "Only Transaction and EMI Events support narrowing by attribute
today" for Journey/Offer/Card Events — a label and a hint pointing at
nothing, for every event category except the two that actually render
`ConditionRows`. `ConditionsSection` (`ConditionRows.tsx`) now returns
`null` outright when no entity resolves, instead of that empty-state
block. `GoalDefinitionStep.tsx`'s wrapping "Goal Conditions" section
label is now also conditional on the same entity check, so it doesn't
hang on screen with nothing under it. `NodeForms.tsx`'s two bare call
sites (Entry · Event, Wait for Event) needed no change — they already
render `ConditionsSection` without an external label wrapper, so a
`null` return cleanly removes the whole block.

**Checked directly against `journeysnudgesemi/emi-conversions-prototype.html`
(the original plain-HTML prototype's "event-based nudges" feature,
not this app) per a direct question**: Journey Events and Offer Events
*do* support condition narrowing there — just via a different mechanism
than Transaction/EMI Events, which is why nothing carried over. Journey/
Offer Events use a **single locked attribute per event type**
(`EVENT_ATTR_BY_TYPE`: `Journey Progress`→Status, `Pageload`→Page Name,
`Button Click`→Button Name, `Outcome Issuance`→Outcome Status) with a
free-text operator + value, plus separate category-level scoping fields
shown above it (Journey + Batch for Journey Events; Offer Type + Offer
Name for Offer Events) — never the generic multi-attribute entity-based
`condRow()`/`ConditionRows` builder, which that file reserves
specifically for Transaction/EMI Events ("unlike Journey/Offer Events,
each [Transaction/EMI] genuinely needs multiple independent filterable
attributes... instead of one locked attribute"). None of this — the
locked-attribute map or the scoping fields — exists anywhere in this
port's `sharedConstants.ts`.

**Decision, explicitly confirmed**: hide the dead-end block now (done,
above); treat porting the locked-attribute narrowing pattern for
Journey/Offer Events as a separate, deliberate follow-up, not bundled
into this fix — it touches four call sites (Goal, Entry · Event, Wait
for Event, Condition's "Entry event attribute" source) and introduces a
second condition paradigm alongside the existing entity-based one, not
a one-line change.

Verified: `tsc --noEmit` clean, unit tests (82/82, unaffected — no test
asserted the removed hint text), e2e tests (28/28, unaffected), and live
Playwright screenshots of the Goal step for both Journey Events (block
now fully absent) and Transaction Events (unaffected, `ConditionRows`
plus "+ Add condition" still render exactly as before).

## 2026-10-09 (cont'd) — Entry · Audience: additional entity-scoped filters ("Account = Dormant AND Card = Active")

Direct question, reasoned through before building: why couldn't
Transaction history just be another Entity option, and why couldn't
Entry · Audience combine conditions across more than one entity (e.g.
Account **and** Card) in one audience? Two different answers:

**Transaction history staying separate is correct, not arbitrary.**
Account/Card/Customer conditions are one-row-per-member attribute
matches ("this Account's Status = Dormant"); a transaction isn't 1:1
with a customer that way — it's an existence-over-many-records question
("does a matching transaction exist in the last N days"). Folding it
into the entity+conditions shape would mean the same mechanism quietly
means two different things depending on what you picked — the kind of
confusion already flagged for the Dormant-attribute gap in Known
Limitations. This part of the design holds.

**But only supporting one entity at a time was a real, un-defended gap.**
"Account = Dormant AND Card = Active" is a completely plausible segment
and the data model genuinely couldn't express it — Entry · Audience only
ever had one `entity` + one `conditions[]`. Two redesigns were discussed:
a bigger unified `groups[]` model (every filter, including Transaction
history, becomes one item in one repeatable AND'd list — more correct
long-term, but real migration + UI rebuild), and a smaller one (keep
today's primary `entity`/`conditions` and the existing `txnHistoryEnabled`/
`txnHistory` toggle exactly as they are, just add a repeatable list of
*more* entity-scoped blocks alongside them). User chose the smaller one.

**Implemented**: `DripEntityConditionGroup` (`graphTypes.ts`) — `{entity,
conditions}`, the same shape the primary block already uses. `ENTRY_SEGMENT`'s
default config gained `extraEntityGroups: []` (`defaultConfig.ts`). A new
shared `EntityConditionBlock` component in `NodeForms.tsx` renders one
Entity-select + `ConditionRows` pair — used for both the existing primary
block (unchanged logic, no removal affordance) and each entry in
`extraEntityGroups` (independently removable via the same `.cond-remove`
"✕" convention used for branches/conditions elsewhere). "+ Add another
entity filter" appends a new group (seeded with one blank condition row,
same convention as the primary); each group's own Entity switch clears
its own conditions on change (same stale-value-type fix already applied
to Branch's attribute switch). A hint line states the AND semantics
explicitly: "Every filter here is AND'd together — a customer must match
all of them."

**No new validation** — extra groups are exactly as lenient as the
primary block already was (zero conditions is harmless, not required);
`dcAddFormValid` needed no changes.

**Backward compatibility**: every existing saved campaign simply lacks
`extraEntityGroups` on its `ENTRY_SEGMENT` node's `_config` — read
defensively as `p.extraEntityGroups || []` at the only read site. No
migration, same pattern as every other optional field added this
session.

Verified: `tsc --noEmit` clean, unit tests (85/85, 3 new — default
shape, extra groups surviving `dcConfirmAddNode` untouched and staying
out of canvas meta, and the explicit legacy-config-missing-the-field
case), e2e tests (29/29, 1 new — add a primary Account/Dormant block,
add a second Card/Active block via "+ Add another entity filter", save,
reopen, confirm both survived), clean production build, and live
Playwright screenshots of the exact "Card.Status=Active AND
Account.Status=Dormant" example confirming it holds before and after
save/reopen.

**Left for later, explicitly**: the bigger unified `groups[]` redesign
(which would also let Transaction history itself repeat, e.g. "a deposit
in 30 days AND no withdrawal in 90 days" as two separate groups) remains
on the table as a deliberate follow-up, not bundled into this smaller
fix.

## 2026-10-09 (cont'd) — Journey/Offer Events narrowing, ported: locked-attribute conditions + scoping fields

Ported the locked-attribute mechanism the previous entry documented as a
confirmed gap — Journey/Offer Events can now be narrowed on Goal
Definition, Entry · Event, Wait for Event, and Condition/Branch's "Entry
event attribute" source, the same four places Transaction/EMI Events'
entity-based narrowing already worked.

**New constants, `sharedConstants.ts`**, all sourced directly from
`journeysnudgesemi/emi-conversions-prototype.html`'s separate
event-based-nudges feature (its `EVENT_TRIGGER` step), not this app's own
original Drip Campaigns prototype — that one fell back to `condRow()`'s
generic free-text-attribute path for these categories instead (its own
`DC_EVENT_ENTITY` comment: "Journey/Offer/Card Events have no such entity
yet... so they fall back to a plain text attribute name"). The richer
mechanism below is the one confirmed specifically against the
event-based-nudges wizard, per direct instruction to check that feature:
- `EVENT_ATTR_BY_TYPE` — one locked attribute per event type, not a full
  entity attribute set: `Journey Progress`→Status, `Pageload`→Page Name,
  `Button Click`→Button Name, `Outcome Issuance`→Outcome Status.
- `LOCKED_ATTR_OPERATORS` — `Equals · Not Equals · Greater than · Less
  than · Is`, the exact operator list that source uses for this pattern
  (a different, shorter list than the entity-based one).
- `BATCH_OPTIONS` — Journey Events' own scoping select, newly ported
  (`JOURNEY_OPTIONS` was already ported and reused as-is).
- `OFFER_TYPE_OPTIONS` — Offer Events' own scoping select. The real,
  reused constant from elsewhere in the same source file — its
  `EVENT_TRIGGER` step's own inline Offer Type list (`['CVP','Campaign',
  'Merchant']`) is a separate, shorter, inconsistently-named stub that
  was never wired to this constant, so this port uses the real one
  instead of replicating the stub.
- **Offer Name has no real catalog anywhere in that source** — its
  `EVENT_TRIGGER` step hardcodes exactly one example
  (`'Festive EMI Push'`) and nothing else. `IBL_CAMPAIGNS` elsewhere in
  the same file looks adjacent but is unrelated demo-data-generation
  filler for an EMI-conversions analytics table (its own comment: "kept
  realistic-length... so Nudge → Conversion's pagination actually has
  something to page through in the demo"), not a verified list of real
  offer names for this feature. Presenting it as one would have been
  inventing a catalog that was never actually built. Offer Name is a
  free-text field here for that reason, not a constrained select.
- `resolveEntryEventAttrSource(eventCategory, eventType)` — centralizes
  "what does this entry's event actually resolve to" into one function,
  reused by `ConditionsSection`/`SplitForm`/`DecisionSplitForm` so they
  can't resolve it differently. Exactly one of `{entity, lockedAttr}` is
  ever non-null: Transaction/EMI Events resolve a real entity (unchanged,
  existing path); Journey/Offer Events resolve a locked attribute once
  their `eventType` is known; anything else (Card Events, or no
  `eventType` picked yet) resolves neither.

**Card Events confirmed as a genuine gap in the source itself, not just
this port** — checked directly before building anything. The
event-based-nudges `EVENT_TRIGGER` step's own `entityForCat` is a 2-way
ternary (`eventCategory==='Transaction Events' ? 'Transaction' :
'EMI Request'`) with no Card Events branch at all, even though Card
Events is routed into the same code path via its `isNew` flag — a latent
bug in the source, not something to silently copy. This app's own
`DC_EVENT_ENTITY` comment already said as much ("Journey/Offer/Card
Events have no such entity yet"). Card Events still resolves to nothing
on both axes (no entity, no locked attribute) and `ConditionsSection`
still renders nothing for it — unchanged, deliberately.

**Data model**: `DripGoal` (`graphTypes.ts`) gained four optional fields
— `journey?`, `batch?`, `offerType?`, `offerName?` — same pattern as
every other optional addition this session. `ENTRY_EVENT`/`WAIT_UNTIL`'s
default configs (`defaultConfig.ts`) gained the identical four fields on
their own untyped `_config`, blank by default.

**New shared component**, `EventScopingFields.tsx` — one component, three
call sites (Goal Definition, Entry · Event, Wait for Event), so Journey's
Journey+Batch selects and Offer's Offer Type+Offer Name fields can't
drift between them. Renders nothing for any other category.

**`ConditionRows`/`ConditionsSection` extended, not duplicated** — both
gained an optional `lockedAttribute` prop alongside the existing
`entity` prop. When set: the attribute cell renders as a disabled,
pre-filled input instead of a picker or the free-text fallback; operator
options come from `LOCKED_ATTR_OPERATORS`; every row's attribute is
force-set to the current locked value on every edit (`setRow` always
merges `{attribute: lockedAttribute}` into any patch when locked) — the
same "re-sync on every write" fix as the original prototype's own
`d.triggerConditions[0].attribute = lockedAttr` force-overwrite, just
done through the normal `onChange` flow instead of a render-time side
effect, so a row stays correct if `eventType` changes after rows already
exist (Pageload → Button Click relocks "Page Name" rows to "Button
Name" the next time any field on them is touched).

**`entryEventType` threaded alongside `entryEventCategory`** —
`DripBuilder.tsx` gained a parallel `entryEventType` state (same
derivation: read straight from the entry node's own `label`, since an
`ENTRY_EVENT`'s label IS its eventType per `dcRecomputeLabelMeta` — same
reasoning `entryEventCategory` already used reading `meta`, extended
here rather than invented fresh), threaded through `AddEditDrawer.tsx`'s
`NodeForm` to `SplitForm`/`DecisionSplitForm`. Needed because the locked
attribute depends on the specific event type, not just the category —
Journey Events alone has three event types, each locking a different
attribute. `confirmEditNode` doesn't refresh this state (same existing
asymmetry `entryEventCategory` already had — not fixed here, out of
scope for this pass).

**Branch (DECISION_SPLIT)** gets the identical locked-attribute
capability Condition does — same `resolveEntryEventAttrSource`, same
`LOCKED_ATTR_OPERATORS`, same free-text `ValueField` fallback (already
correct for a `null` `attrMeta`, needed no changes). No new Branch-
specific scoping UI — Branch only ever needed the one condition-shaped
piece, not the Journey/Batch/Offer Type/Offer Name selects, which belong
to the Entry/Wait-for-Event node that already fixed those. `p.attribute`
is force-set to the locked value the moment Source is switched to
"Entry event attribute" (inside that select's own `onChange`, mirroring
the original prototype's force-overwrite approach) — `dcAddFormValid`
and `dcRecomputeLabelMeta`'s canvas label both needed zero changes, since
both already read `p.attribute` as the one source of truth and it's now
always correctly populated in this mode.

**Validation**: no new validation logic anywhere. `dcAddFormValid`'s
existing SPLIT fallback (`customConditions.some(c => c.attribute)`)
already covers the locked-attribute case correctly, since every row's
`attribute` is always non-empty once added. Its existing DECISION_SPLIT
check (`attribute` populated + every branch filled in) already covers
Branch's locked-attribute case the same way. ENTRY_EVENT/WAIT_UNTIL's
existing check (`eventType` only) was already correct and untouched —
conditions, locked or otherwise, were never required for those two types.
Scoping fields and locked-attribute conditions are fully optional
everywhere, consistent with every other condition list in this app (0
rows is a meaningful state on its own, same precedent as Transaction
history's own filters).

**Backward compatibility**: every old saved Goal/`ENTRY_EVENT`/
`WAIT_UNTIL` simply lacks `journey`/`batch`/`offerType`/`offerName` —
read defensively (`value.journey || ''`, etc.) everywhere, no migration.

**A real, pre-existing test-infrastructure bug surfaced and fixed along
the way**: `addEntryEvent`'s shared e2e helper (`builder.spec.ts`) and
two inline duplicates of the same pattern (`canvas-layout.spec.ts`,
`app-flow.spec.ts`) all assumed Event Type sits at a fixed select index
(1) inside the Entry · Event drawer. Journey/Offer Events now insert
their own scoping selects between Event Category and Event Type, which
silently shifted that index and broke roughly half the existing e2e
suite on the first full run after this change (not a product
regression — confirmed directly via screenshots that the new select
order is correct) — all three now resolve the right select by its own
field label instead of position, immune to however many fields a
category inserts before it.

Verified: `tsc --noEmit` clean, unit tests (93/93, 11 new — constant/
resolver coverage for every category including the Card Events gap,
Condition and Branch building real graphs off a locked attribute via
`dcConfirmAddNode`, confirmation that `dcAddFormValid` needed zero new
logic for either node type, and backward-compat/optionality checks for
Goal/`ENTRY_EVENT`/`WAIT_UNTIL`), e2e tests (31/31, 3 new — Goal
Definition's full Journey Events flow through save/reopen, Condition off
a Journey Events entry, Branch off an Offer Events entry — plus the
three index-based test fixes above), clean production build, and live
Playwright screenshots of every new surface (Goal's scoping fields and
locked-attribute row, Entry · Event's Offer Type/Offer Name fields, a
real Condition Yes/No fork reading "Outcome Status = Redeemed?", and a
real 2-branch Branch reading "Button Name" with "Apply Now"/"Learn
More"/catch-all).

**Not done, deliberately**: Card Events narrowing was not built — it
isn't real in the source this was ported from either (see above), so
building it here would mean inventing a mechanism from nothing rather
than porting one. No backend validation of which journeys/batches/offer
types/offer names are real in production — these are the same UI-picker
option lists the rest of this app's `ELIGIBILITY_META`/`EVENT_CATEGORIES`
already are, not verified against a live source of truth.

## 2026-10-09 (cont'd) — Transaction becomes a real Entity choice on Entry · Audience, not a separate toggle

The "smaller" multi-entity design from the previous round kept
Transaction-history as a separate toggle, outside the new
`extraEntityGroups` list, on the claim that it couldn't share the
entity+conditions shape at all. Directly challenged, twice, in
conversation — first on "why can't Transaction just be an entity," then
again on "why does it need a different 'kind' even in a unified list."
Both times the honest answer was: it doesn't. Reconsidered from
scratch rather than defended:

- Transaction's own attributes (Transaction Type, Status, Amount, MCC,
  Initiated By) already exist in `ELIGIBILITY_META` and already render
  through the same `ConditionRows` every other entity uses — nothing
  new needed there.
- The only things Transaction needs that Customer/Account/Card don't
  are a lookback window and an existence direction — not a different
  shape, just three more optional fields, meaningful only when
  `entity === 'Transaction'` and silently unused otherwise.

**Implemented**: `DripEntityConditionGroup` (`graphTypes.ts`) gained
`lookbackDuration?`, `lookbackUnit?`, `existence?` — same shape for the
primary block and every `extraEntityGroups` entry. `ENTITY_OPTIONS`
(`NodeForms.tsx`) gained `'Transaction'` as a real fourth choice.
`EntityConditionBlock` renders the usual Entity select + Conditions,
then — only when the chosen entity is `'Transaction'` — a `Filters`
label instead of `Conditions` (same `ConditionRows`, same component,
just relabeled since "filters" reads more naturally for a transaction)
and `TxnLookbackFields` underneath (Lookback duration/unit + Match
exists/none), extracted out of `TxnHistoryFields.tsx` into its own
reusable piece so Condition's existing "Transaction history" source
(a separate, mutually-exclusive `customSource` picker, not a repeatable
list, deliberately untouched this round) keeps working unchanged.

**Retired entirely**: the "Also require transaction history" toggle
row, and `txnHistoryEnabled`/`txnHistory` on `ENTRY_SEGMENT`'s config.
Replaced outright rather than kept alongside, per explicit instruction
— nothing has reached clients or even tech yet, so there was no reason
to carry a deprecated parallel path. No seed campaign used the old
fields, so nothing needed migrating.

**Validation**: `dcAddFormValid`'s `ENTRY_SEGMENT` check now walks the
primary block plus every `extraEntityGroups` entry, requiring a
positive `lookbackDuration` only for whichever ones have
`entity === 'Transaction'` — everything else needs no such check, same
leniency as before.

**What this quietly also fixes**: because the list was already
repeatable, a campaign can now express two independent transaction
checks in one Entry · Audience node (e.g. a deposit in 30 days AND no
withdrawal in 90 days, as two separate `extraEntityGroups` entries,
both with `entity: 'Transaction'`) — the exact gap the "repeat
Transaction-history on its own" option from the previous round would
have solved, now solved for free by the more general fix instead.

Verified: `tsc --noEmit` clean, unit tests (98/98, 3 new — Transaction's
lookback validation on the primary block and independently per extra
group, and persistence of its lookback/existence fields through
`dcConfirmAddNode` while coexisting with another entity in
`extraEntityGroups`), e2e tests (32/32 — the old toggle-specific test
rewritten for the new Entity = Transaction flow, every other test
including the Account+Card multi-entity one unaffected), clean
production build, and a live Playwright screenshot confirming Filters +
Lookback + Match render correctly under Transaction and combine with a
second Account entity block via the existing "+ Add another entity
filter" link.

## 2026-10-10 — Milestone Progress %/Engagement Tier removed outright
(confirmed fabricated); real replacement traced in ironbank-face-main
and built as a new Milestone condition across Entry/Condition/Branch

**Removal, on explicit instruction ("remove made up altogether from
everywhere").** An audit of `ELIGIBILITY_META`'s provenance (prompted by
"how did u get these dropdown values?") traced every Customer/Account/
Card attribute to the real `eligibilityTotalList` in ironbank-face-main's
`smartNudgesConstants.ts` — except two: `Milestone Progress %` and
`Engagement Tier`, added to `Account` earlier purely to give a Spend
Milestone campaign something to branch on, with zero backing in that
constant or anywhere else. Removed from both `ELIGIBILITY_META` copies
(this app's `sharedConstants.ts` and the original
`journeysnudgesemi/emi-conversions-prototype.html` it was ported from),
with every test/doc reference swapped to real attributes instead
(`Transaction Amount`, `Account.Status = Dormant`) rather than left
pointing at something that no longer exists.

**Real replacement, traced directly in ironbank-face-main, not
invented.** User asked "check original ib-face in nudges where this
promotional nudge sits — see what happens when there is a milestone
offer coming in the dropdown." Found: a "Promotional Nudge" scopes its
*entire* User Base eligibility to one `MILESTONE` entity
(`eligibilityTypeList`'s `PROMOTION` case) — not an attribute layered
onto Customer/Account/Card, the *whole* eligibility mechanism for that
nudge type. `createEligibilityComponent.js`'s own Milestone-specific
branches: pick one already-configured milestone benefit live via
`BenefitInput` (`isMilestone:true`), then either an `IS` check
(Completed/Not Completed — picking either auto-sets `value:"100"`,
preserved as-is even though it's arguably a real-app quirk, not
"fixed") or a numeric/percentage comparator from the real 8-value
`deliveryValueListSuperSet` (`GT`/`GTE`/`LT`/`LTE`/`BETWEEN`/`GTE_PCT`/
`LTE_PCT`/`IS`) against that benefit's progress.

**Scope widened twice more by the user, each a real, confirmed fit, not
scope creep**: "this can even come in entry right?" — confirmed yes,
and the *more* canonical placement, since the real form uses Milestone
as the entire Promotional-Nudge eligibility, not an add-on. "It should
be in branch as well na?" — confirmed yes, since the percentage
operators only earn their keep with more than two outcomes (banding
progress into tiers), which only Branch's N-way routing can express.

**Built**: one shared `MilestoneConditionFields`/`MilestoneValueField`
component (`src/wizard/MilestoneFields.tsx`), a new
`DripMilestoneCondition` shape (`graphTypes.ts`:
`{benefitId, operator, value, value2?, statusChoice?}`), a static
illustrative `MILESTONE_BENEFITS` list (4 entries) and the real 8-value
`MILESTONE_OPERATORS` vocabulary (`sharedConstants.ts`) — wired into
three places:
- **Entry · Audience** — `Milestone` as a 5th `entity` option
  (`ENTITY_OPTIONS`), `EntityConditionBlock` branches to
  `MilestoneConditionFields` instead of `ConditionRows` when picked.
  `conditions[]` simply unused for this entity, same "extra optional
  fields, not a different shape" precedent Transaction's own lookback/
  existence already established.
- **Condition (SPLIT)** — `Milestone` as a 5th `customSource`, stored on
  a new `p.milestone` field, same Yes/No shape every other source uses.
- **Branch (DECISION_SPLIT)** — `Milestone` as a 4th `source`: one
  benefit picked once (`milestoneBenefitId`), then each branch
  independently picks its own operator/value against that same benefit
  — the real use case for the percentage operators (e.g. `≤ 25%` →
  "needs a nudge", `25–75` → "on track", `Completed` → "reward now").
  Switching source to Milestone resets every existing branch's operator
  to `IS`, same "stale operator from a different vocabulary" reset the
  Attribute picker already does on a real attribute change.

`dcMilestoneSummary`/`dcDecisionBranchSummary` (`labelMeta.ts`) produce
real canvas labels ("Spend ₹75,000 in first 120 days — Completed?",
"≥ 75%", "25–75"), not raw operator dumps.
`dcMilestoneConditionValid`/`dcAddFormValid` (`defaultConfig.ts`)
require a real benefit + complete value before Add Step enables,
checking both the generic `'Between'` and Milestone's own real
`'BETWEEN'` spelling.

**DRIP-003 (Spend Milestone Rewards) rebuilt** around the real
mechanism: each of its 4 independent checkpoints (Month 1/3/6/12) went
from a flat `Wait → Send → Exit` to `Wait → Condition (Milestone:
Tier-N benefit, Is Completed?) → Yes: Send reward + Exit "Reward
sent"; No: Exit "Milestone not reached"` — verified via real headless-
Chrome interaction (canvas labels render correctly for all 4 tiers, the
edit drawer correctly pre-fills Source/Benefit/Condition/Value for the
Tier 1 node).

**Verified**: `tsc --noEmit` clean, unit tests (107/107, 9 new — SPLIT's
Milestone validity/Yes-No-pair/summary across operators, DECISION_SPLIT's
benefit requirement/BETWEEN-spelling/real edge labels, ENTRY_SEGMENT's
per-block Milestone validity including inside `extraEntityGroups`), e2e
tests (35/35, 3 new — Condition's Milestone source incl. the operator-
switch value-widget change, Entry · Audience's Milestone-entity
Add-Step gating, Branch's per-branch Milestone operators), clean
production build.

**Both artifacts updated and republished**: Node Reference gained a new
shared "Milestone condition" section (mirroring the existing
Transaction-history/Locked-attribute condition sections), a Milestone
entity card in Attributes by entity, updated config tables for all
three node types, and the Spend Milestone use-case card rewritten from
"not currently buildable" to describe the real, built solution. Product
Overview's three matching config tables updated in the same simple-
sentence style, no artifact left out of sync.

## 2026-10-11 — Parallel paths: the one campaign shape the builder
couldn't make, found by actually attempting the build

**Prompted by "the seeded data is fine but will we able to replicate it
via the create wizard? hv u ran that test?"** — a fair challenge. The
Milestone work had been verified in isolation (field by field, drawer by
drawer), but never by building DRIP-003's actual *shape* through the UI.
Attempting it found a real wall.

**The audit, widened on request** ("not just drip-003; check all our use
cases so we have the full picture"): all 6 seed campaigns checked
structurally (find every node with >1 outgoing edge whose type isn't a
real split type), plus the 4 real campaign specs. **9 of 10 buildable;
one gap, appearing twice — D. Spend Milestone ≡ DRIP-003, so really one
gap.**

**The gap** (`layoutGraph.ts`): `growSlotIds` was only computed for nodes
with ZERO outgoing edges, so a plain node got one "+" and lost it forever
once used. The multi-edge types (Condition/Branch/Experiment/Goal Check/
Wait for Event) are all *routing* — one customer takes exactly one path.
None did *fan-out* — one customer takes every path, which is what "four
independent checkpoints" means. Convergence wasn't an escape either:
"Connect to an Existing Step" had been deliberately removed during the
React port.

**The finding that set the scope**: the reducer ALREADY supported
fan-out — verified by running three `growLeaf` calls on one node and
getting three correct independent children. Pure UI-affordance gap, not
a data-model one.

**One rule, three readers** (`nodeMeta.ts`: `dcIsRoutingNode` /
`dcCanFanOut`). Derived from node type, never stored per edge, because
three things must never disagree about it: whether the canvas offers
"+ Parallel path", whether an edge's label is inline-editable, and
whether analytics divides arrivals or passes the full count. A stored
flag could drift from the node's actual type; a derived rule can't.

**Built:**
- **"+ Parallel path"** — hover-revealed on any fan-out-capable node that
  *already has* a child (with zero children the ordinary "+" slot is the
  one obvious way to add the first; two controls for one action is just
  noise). Targets the existing `growLeaf`, so zero reducer change.
- **Inline path naming** — new `dcRenameEdge`, click-to-edit on the edge
  chip. Offered only where a node genuinely has >1 path: a lone linear
  connector is already unambiguous. **Caught this one from a
  screenshot** — the first cut put a "+ Name" prompt on nearly every
  connector in the campaign, which was real visual noise, not a
  theoretical worry. Never offered on a routing node: those labels belong
  to its own `branches[]`/fixed Yes-No, and a second owner would mean the
  next drawer save silently overwrote what was typed on canvas.
- **Analytics counting fix** — a real correctness bug this surfaced, and
  one I'd initially missed when calling the change "just a button."
  `dripAnalytics` divided arrivals whenever a node had several children:
  right for routing, wrong for fan-out. Four parallel checkpoints are
  each reached by *everyone* who entered, not a quarter each. Left
  unfixed, every fan-out campaign would have under-reported each path's
  reach by its own path count.

**Verified by building DRIP-003's full shape through the real UI** — all
four tiers via "+ Parallel path", each `Wait → Condition (Milestone) →
Yes: Send + Exit / No: Exit`, then naming all four paths. Result: 21
node cards (exactly matching the hand-authored seed's 21), 0 open
branches, labels exactly `["Month 1","Month 3","Month 6","Month 12"]`
and nothing else on the canvas, zero console errors.

**Tests**: unit 110→112 (fan-out siblings-not-a-chain, `dcRenameEdge`
trimming + sibling isolation, the routing/fan-out rule itself, plus two
analytics tests asserting fan-out paths each carry ~the full count while
a routing node's still sum to its arrivals); e2e 35→37 (the real
"+ Parallel path" flow incl. its absence at zero children, and that a
lone linear connector is never offered a name). Both suites green, clean
build. **Two of my own test assertions were wrong and the tests caught
them** — a Pause's dangling open slot isn't "no outgoing edge," and path
counts must be compared against the entry node's own arrivals, not the
campaign total (the entry holds some back as still-in-sequence).

**Honest limit, documented in both artefacts rather than glossed**: the
data model has no path limit, but the canvas does in practice — four
parallel paths a few steps deep already needs panning at a normal window
size, and much past six would be hard to take in even with zoom and the
minimap. Hit this during verification: the 4th tier's card landed under
the left rail at a 1680px viewport.

**Artefact IA fix, from "didnt we make changes here? we were going to
have multi entiy na"** — `extraEntityGroups[]` *was* documented, just
last in the table, after the recurrence fields, so it read as missing.
Both artefacts' Entry · Audience tables reordered to group all the "who
qualifies" fields together (entity, conditions, milestone, transaction
lookback, extra entity filters) ahead of the "when does it re-run" ones.
Row counts checked before/after (12 and 8) to confirm the reorder lost
nothing. A real lesson: a capability buried at the bottom of a config
table reads as absent, and "it's in there, scroll down" is the wrong
answer.

**Follow-up, same day — the parallel-path labels looked broken.** User
screenshot: two named fan-out paths whose connector lines read as a
severed box rather than a labeled line. Reproduced the exact shape
headlessly and measured rather than guessing from the image — the chips
themselves were fine (96px, correct padding/background), so the chip
wasn't the fault. The real cause was *placement*: a label sat at the
path's geometric midpoint, and because fan-out children are spread wide
apart, a smooth-step path between them has a long horizontal run with
its midpoint right in the middle of it. The chip's opaque fill then cut
the connector in half. Routing labels (Yes/No, branch arms) never showed
this because those are short near-vertical drops, where a chip correctly
reads as sitting *on* the line.

Fixed by anchoring a parallel path's name just above the step it leads
to instead of the midpoint — which also states the truer thing: the name
belongs to the path arriving at that step. Scoped to fan-out labels only
(`anchorToTarget = !!onRename`); routing labels keep the midpoint, so
the long-standing chip-overlap layout tests are unaffected (verified —
all 6 seed campaigns still pass). 112 unit / 37 e2e green, clean build.

**Lesson, consistent with this file's own layout-debugging history:**
"looks broken" in a canvas screenshot is a geometry question, not a
styling one. Measuring the element first ruled out the obvious suspect
(the chip) in one step and pointed straight at where it was positioned.

## 2026-10-12 — Goal Check becomes addable by hand; Condition's "Goal"
source removed. One question, one node type.

**Prompted by two questions on the taxonomy card** ("we have the system
evaluation only as auto-insert; we should hv it in drawer as well? or is
that goal reached is?", then "should we remove goal from condition and hv
it outside? and is 'goal reached' needed then?"). The first answer was
"nothing's missing, Condition's Goal source is the manual route" — true,
but checking the code properly for the second question showed that answer
was papering over a real flaw.

**The flaw, verified in the reducer, not assumed.** The same question —
has the campaign Goal been achieved? — was answerable two ways that built
*different graphs*:
- auto `GOAL_CHECK` (campaignReducer L61-65): creates the check AND wires
  Yes → Goal Reached.
- Condition with `customSource: 'Goal'` (L126-137): creates the check and
  leaves BOTH arms open.
Two node types, two shapes, two canvas appearances, for one question —
decided purely by how it got added. "Goal" was also the odd one out among
Condition's sources: the other five all ask about the customer or the last
message; this one asked about the campaign.

**Decided: remove the source, make the node addable.** Checked first that
nothing depended on it — zero seed campaigns, zero tests used
`customSource: 'Goal'` — so no migration. `GOAL_CHECK` joins the Decisions
group (it forks Yes/No exactly like Condition and Branch; "System
Evaluation" as a category retires, since it's no longer system-only). A
hand-added one builds the identical node and the identical wiring, with
one deliberate difference: it isn't flagged `autoGenerated`, so it carries
no "System step — Customize" badge, which would be nonsense on something
explicitly asked for. Disabled in the picker with a stated reason while no
Goal exists — same shape of gate Goal Reached already had.

**Goal Reached stays, and the reasoning matters**: it isn't a check, it's
the finish line. Goal Check asks; Goal Reached records, and analytics
needs that split (reachedGoal vs exitedWithoutGoal). It also has an
independent use the Goal Check route can't cover — declaring "landing on
this Branch arm *is* success" with no check at all.

**Two real bugs this surfaced, both caught by the tests rather than
inspection:**
1. **A duplicated type list that had silently drifted.** `DripBuilder`
   kept its own hand-maintained `ALL_STEP_TYPES` alongside nodeMeta's
   `DC_STEP_TYPES`. Adding GOAL_CHECK to the shared one did nothing —
   the tile never rendered, because the picker read the local copy.
   Deleted the duplicate and pointed it at `DC_STEP_TYPES`. One list,
   one place.
2. **The Goal Check drawer had no confirm button.** Its footer was
   Close-only, correct back when the node could only ever be *viewed*
   (clicked on an already-inserted one), wrong the moment it could be
   added. Gated on `isEditing` instead of on the type.

**Dead code removed rather than silenced**: `dcAddFormValid`'s `goal`
param, `SplitForm`'s `goal` prop and `NodeForm`'s pass-through all became
genuinely unused once the Goal source went. Deleted the params instead of
underscore-prefixing them — the build's `noUnusedParameters` caught all
three.

**Verified**: 117 unit (5 new — hand-added Goal Check wires Yes→Goal
Reached like the auto one, its question derives live from the Goal, it
isn't flagged autoGenerated, Condition rejects a legacy 'Goal' source,
both types still in the Add Step list), 39 e2e (2 new — the tile is
enabled and builds the right shape with a Goal set, and is present-but-
disabled without one), clean build. Both artefacts updated: taxonomy card,
index table, node card, glossary, and Condition's source list; the
System Evaluation category is gone from both.

**Process note**: my first answer to the first question was "nothing's
missing." It was literally true and still the wrong answer — the
capability existed but via a second mechanism that behaved differently.
Worth remembering that "can the user do X?" and "is there exactly one
coherent way to do X?" are different questions, and only the second one
catches this class of problem.

## 2026-10-12 (cont'd) — One icon per node type, not per category

User, on the Add Step picker: "can we see if we can keep icons unique —
colour scheme can be same for a section." Correct, and it exposed that
the original rule had backfired. `DC_CATEGORY_ICON` gave one glyph per
category on the stated reasoning that per-type icons would be icon
overload (Phase 2 §10) — but inside a category that left the rows
visually identical: Wait and Wait for Event both a clock, Condition and
Branch both the same fork, Entry · Audience and Entry · Event both a
flag. In a picker that lists them as adjacent rows, the glyph carried no
information at all, which is the opposite of restraint.

Replaced with `DC_NODE_ICON`, keyed by node type. Colour still comes from
the category (`.icon-box.{cat}`), so a section still reads as one family
— only the glyph differentiates within it, which is exactly what was
asked for. Send was already the precedent: it had long overridden its
category icon with a per-channel one, so "a more specific glyph where
it's more informative" was the real rule all along.

New glyphs, each chosen for a semantic difference rather than just
looking different: Entry · Audience → `users` (a named group of people)
vs Entry · Event → `flag` (something firing); Wait → `clock` (time
passing) vs Wait for Event → `bolt` (the thing being awaited —
deliberately not a clock variant, since a clock with a small badge is
unreadable at ~13px).

**Caught and fixed my own first attempt before shipping.** Condition and
Branch initially differed only by an extra output dot (2-way vs 3-way) —
semantically honest, but invisible at the size these actually render,
reproducing the very problem being fixed. Redrew them to differ in
overall SHAPE, which survives at 13px: Condition is a two-way Y (a
question with two answers), Branch is a trunk with stacked arms (a list
of routes). Verified by screenshotting the real picker, not by reasoning
about the path data.

Verified: 117 unit, 39 e2e, clean build — no test touched icons, so the
suite passing confirms this changed presentation only.


## The Campaign Designer has moved out — 2026-10-22

The agentic Campaign Designer lived in this folder for a while and does not
any more. It is its own repository:
**https://github.com/amoghpm6298/campaign-designer-ag**, branch
`designer-standalone`, where the designer is the root rather than a
subdirectory. Its history and standing design decisions are in that repo's
`server/CLAUDE.md`.

**Why it left.** Nothing in this builder imported it, and it could not be
deployed with this app in any case: the agent's API is served by a Vite
DEV-SERVER plugin, so the static Vercel build published a designer whose
first message always failed. The only thing tying them together was a build
script that copied one into the other's output.

**What went with it:** `server/`, `src/designer/`, `src/designer-app/`,
`agent-proto/`, `eval/`, `designer.html`, `vite.designer.config.ts`, the
agent docs, and 55 of the 58 unit test files. `src/data/knowledgeShape.ts`
and `src/data/conditionValidation.ts` went too — both existed only so the
agent's server could share them, and nothing here read either one.

**THE ONE THING TO KNOW IF YOU CHANGE THE CAMPAIGN MODEL.** The designer
carries its OWN COPY of this app's reducer, canvas, node drawer and campaign
types — about 4,900 lines across 26 files — because it builds campaigns
through `dcConfirmAddNode` and draws them with `DripCanvas`. That was a
deliberate choice (2026-10-22) over a shared dependency, on the grounds that
this builder has been stable since 12 October while all the work has been on
the agent. The cost is real and is stated rather than hidden: **a change to
`campaignReducer`, `graphTypes`, `sharedConstants`, `nodeMeta`,
`defaultConfig`, `idGen`, `DripCanvas` or `AddEditDrawer` here does not reach
the designer.** If this builder starts moving again, that copy has to be
reconciled, or the designer's central claim — that it produces the same kind
of object a person would build by hand — stops being true.

## 2026-10-23 — One filter row everywhere: what, comparison, value

Entry · Audience, Condition and Branch each used to ask a different
question before you could state a filter. Entry asked for an Entity,
Condition asked for a Source, Branch asked for a Source and then an
Attribute — three controls for one job, and which filters you could reach
depended on which one you picked. All three now take the same row: **what,
comparison, value**, with the "what" coming from one grouped list.

**The list, in order**: Account, Card, Customer, Transactions, Milestone,
then Entry event and Previous message on Condition and Branch only. There
is no Source control and no Entity control left anywhere.

**Transactions, Milestone, Entry event and Previous message are groups in
that list, not a second kind of form.** They keep the questions they always
asked — Transactions is still fields + exists/none + a lookback (its fields
nest under the row they belong to), Milestone is still one benefit and a
progress comparison (the benefit *is* the what, so it stopped being a
separate control), Previous message is still the previous send's outcome
including a fallback channel. Nothing was dropped.

**Four new Account filters**, listed ahead of the six that were already
there: Current OS amount, Current limit, Assigned limit (the sanctioned
limit, deliberately *not* the unused limit, named in full so the picker
can't blur them), and Utilization. `AttrMeta` gained `unit`, which only
affects display: `20000` is stored and reads as `₹20,000`, `70` reads as
`70%`.

**Comparison wording is now one vocabulary.** Numbers get is / is more than
/ is at least / is less than / is at most / is between. Everything else is
lowercased to match, so a row reads as a sentence and Review repeats it
word for word. Milestone keeps its real operator codes (IS/GT/GTE_PCT/…
from the real Promotional Nudge form) and only borrows the wording; the two
percent codes are told apart by a "(%)" marker in the dropdown and by the
percent sign on the value.

**Three questions were genuinely ambiguous in the brief and were asked
rather than guessed**, because each would have meant hours of rework:
1. *Branch.* It routes N ways on one question, so "add more rows, all AND'd"
   does not fit it. Decided: Branch shares **one** row's what across its
   arms, and each arm keeps its own comparison and value. Entry and
   Condition keep the repeatable AND'd list.
2. *Entry event attribute.* The group list did not include it, but the brief
   also said not to drop any existing filter. Decided: it becomes a sixth
   group, after Milestone and before Previous message, and appears only when
   entry is an Event Trigger and that event resolves something (Card Events
   still resolve neither, so the group is absent rather than empty).
3. *Wording.* The operator list said "is greater than or equal to" while an
   example sentence said "is at least". Decided: "is at least" / "is at
   most", in the dropdown and in Review both, so the two never diverge.

**Nothing migrates on disk.** `dcFiltersOf` reads the new shape when there
is one and the old entity blocks / sources when there isn't, so an untouched
campaign opens with its filters already listed as rows and only writes the
new shape once saved. Old operator spellings map through `LEGACY_OPERATORS`,
so a saved "Greater than or equal to" still reads "is at least". The six
seed campaigns are all still on the old shape and are covered by a test that
walks every seeded node and asserts each sentence is real.

**Validation changed on purpose.** An incomplete row is ignored: it reaches
no sentence, no canvas label and no Review, and it does not block saving,
because a half-typed row is a normal intermediate state. Entry · Audience
therefore never blocks at all — an audience with no filters targets
everyone, which is a real answer. Condition still needs one complete row,
since a Yes/No fork that checks nothing is meaningless. Branch needs a what
plus a complete comparison on every arm, checked by the *same*
`dcFilterRowComplete` an Entry row is checked by, so the two cannot drift.

**Four near-duplicate branch renderers collapsed into one.** Decision Split
had a separate block for Previous-step-outcome, locked-attribute, Milestone
and entity-attribute sources, each re-implementing label + operator + value +
insert + catch-all. One shared what plus one arm list replaced all four, and
`dcMilestoneConditionValid` went with them — Milestone completeness is now
the same rule every other row uses.

**Review and the saved campaign both read the filters back**, one sentence
per filter in the order added, from one shared `FilterReadback`. Review had
never shown conditions at all before this.

**A real React bug caught before it shipped**: the comparison cell
auto-filled a single-option vocabulary by calling `onPatch` *during render*,
which is a side effect in render and an infinite-loop risk. Moved to the
pick handler.

**A verification note worth keeping**: `npx tsc --noEmit` checks nothing in
this repo. The root `tsconfig.json` is solution-style with `files: []`, so
the command exits clean no matter what is broken. The real check is
`tsc -b` (what `npm run build` runs) or `tsc -p tsconfig.app.json --noEmit`.
Several "clean" typechecks early in this round were meaningless because of
it.

Verified: 133 unit (119 → 133, a new `filters.test.ts` covering group order
and placement, the four money filters leading Account, the comparison
vocabulary, unit formatting, the spec's own example sentences, incomplete
rows being ignored, and legacy configs for all three node types), 40 e2e
(10 rewritten for the new UI plus a new walkthrough of the brief's own
verification steps: two Account money filters on entry, the same one on a
Condition, Card/Customer/Previous-message present there, Previous message
absent on Entry, and both sentences read back on Review after save and
reopen), clean production build.

## 2026-10-23 (cont'd) — The milestone filter was wrong: it is an offer plus
a threshold, not a named spend ladder

The four benefits behind the Milestone filter — "Spend ₹25,000 in first 30
days" and three like it — were invented. They baked a target amount and a
day count into the *name*, which is the offer's own configuration, not its
identity. Removed outright, not renamed.

**What a milestone filter actually is**: an offer the program already has,
then a threshold the manager types.
- **Offer** — `MILESTONE_OFFERS`, one place, standing in for whatever the
  program has configured. Names carry no amount and no day count. The list
  is legitimately empty for a program with none, and the picker omits the
  group entirely in that case rather than being filled with an invented
  rule — an empty group reads as a dead end.
- **Comparison** — the same words as every other number filter: is more
  than, is at least, is less than, is at most, is between. No bare "is":
  progress is a threshold question.
- **Progress** — a number the manager types, as a **percent by default**,
  switchable to a rupee amount on the same row. "Is at least 100%" is how
  completed is expressed, so the Completed / Not Completed dropdown is
  gone, and with it `statusChoice`, `MILESTONE_OPERATORS`' eight codes,
  `MilestoneFields.tsx` and `dcDefaultMilestone`.

**Old campaigns open with the offer cleared, never remapped.** A saved
filter pointing at one of the four removed benefits keeps the threshold the
manager typed and loses only the offer, so they pick a real one. Silently
mapping those names onto a different offer would quietly change who the
campaign targets. The same rule applies on Branch, where one remapped offer
would redirect every arm. The old operator codes do map (GTE → is at least,
GTE_PCT → is at least, and so on) since those are the same questions in new
words; `IS` resolves to **no** comparison rather than a guessed threshold,
because the question it asked no longer exists.

The six seed campaigns all still carry the old benefits, so DRIP-003's
milestone checks now open with their offers cleared. That is the intended
behaviour and is what the seed test asserts: no sentence anywhere still
reads "Spend ₹…".

**On a Branch** the offer is chosen once and each arm carries its own
comparison and value, plus the catch-all — the shared-what shape from the
previous round, unchanged. Edge chips shorten to `≥ 80%` / `< 40%`, with the
unit following whichever the arm is set to.

Verified: 131 unit (the milestone block rewritten: the invented names are
absent from the offer list, a removed benefit clears on both Condition and
Branch, the old Completed choice resolves to no comparison, percent is the
default and rupees reads as ₹, is between needs both bounds and carries the
unit on each, a row with no offer is ignored, and a two-arm Branch against
one offer), 40 e2e (the three milestone specs rewritten to pick a real
offer, set 80%, switch to a rupee amount, and route two arms at ≥ 80% and
< 40%), clean build.

## 2026-10-23 (cont'd) — App activity: something the customer did, or did
not do, in the app

A sixth group on the same filter row, not a new source control. A row reads
as one sentence: "Verify OTP happened in the last 1 day", or with a detail
filled in, "Offer clicked, Welcome Offer, happened in the last 7 days".

**The event control is a search, not a dropdown.** Forty seeded events
across Authentication, Cards, Payments and Offers make that obvious rather
than theoretical. Each entry keeps the RAW name the app fires and a short
label a manager reads; the search matches **both**, and the closed field
shows **only** the label. New `SearchSelect` component — built rather than
reusing `MultiSelectDropdown`, which is a checkbox list with no search and
the wrong shape for "pick one out of forty", though it borrows its chrome so
the two read as one family.

**Session id, account id, customer id, card id and the raw timestamps are
absent on purpose.** They identify an occurrence; nobody filters on them, so
they are not events and not details either. A test asserts none of them ever
appears as a detail kind.

**Details follow the event.** `details` on an event lists only what it
actually carries — Offer clicked has Offer, Verify OTP and Enter OTP have
none and show no extra field. A detail left empty means any value, so the
offer list carries an explicit "Any offer" entry rather than leaving blank
ambiguous. Changing the event drops any detail the new one does not have
(`dcDetailsForEvent`), so a value can never leak under a question that no
longer asks it.

**Offers are their own short stand-in list** (`PROGRAM_OFFERS`), names only,
no amounts and no day counts. Deliberately NOT the removed spend ladder, and
separate from `MILESTONE_OFFERS`, which is a different thing.

**Direction and window are both the manager's.** happened / did not happen,
and a whole number of days typed, defaulting to 7 on a new row but fixed at
nothing.

**On a Branch the event is chosen once** and each arm sets its own
direction, window and details — so two arms can name two different offers
against the one event. Arms start blank, the same as every other group's
arms, which is why an arm's direction has to be picked rather than assumed.

**Changing the program clears an event the new program does not emit**
(`dcPruneGraphForEvents`). The ROW stays, with its direction and window
intact and its event blank, because those were real choices and a row
visibly waiting to be re-picked beats one that silently vanished. Lives in
`reducer/programChange.ts` rather than `data/filters.ts` because it also
recomputes the affected node's canvas label, and labelMeta already depends
on filters — putting it in filters would have made that circular.

**Honest limit worth stating**: the stand-in catalogue is the same for every
program, so `dcAppEventsForPrograms` currently returns the whole list
whatever is passed. The clearing rule is real and wired to the program
picker, and is unit-tested against an explicitly restricted event set, but
it cannot fire from the UI until real per-program events exist. That one
function is the single place to narrow when they do.

Verified live, 0 console errors: 40 events listed, typing "otp" narrows to
four and shows short labels only, searching the raw name
("Authentication Transaction Success") finds Continue after OTP, Verify OTP
shows no Offer field and Offer clicked does, and the entry filter reads back
as "Offer clicked, Welcome Offer, happened in the last 7 days" on Review
both before and after save/reopen. 140 unit (9 new), 42 e2e (2 new: the
search/details/round-trip walkthrough and the two-arm Branch), clean build.

## 2026-10-23 (cont'd) — Campaign words on Account and Card, a Card controls
group, and a real Card Events list

**Names are the campaign's, not the column's.** Current OS amount, Current
limit, Assigned limit and Utilization stay exactly as they are, with what
each one means written down beside it: amount owed now, the limit in force
now, the sanctioned limit, and current outstanding over current limit as a
whole percent. Current limit is a separate filter from Assigned limit and
from Total Account Balance, which is not here at all. A current limit of 0
matches nothing — there is no percentage of zero. The prototype computes
none of this.

**Added**: Interest as a rupee amount, and eSign completed / eNACH completed
as yes or no, where Yes means the stored status is success.

**Yes/no filters read Yes and No**, on the row and on Review. Rather than a
new type, `bool` itself now renders that way, so every existing yes/no field
on Card gained it too. A campaign saved when these stored `true`/`false`
still reads correctly — the formatter maps them. Two-valued fields offer one
comparison, because "is not Yes" is just "is No" and offering both is a
choice with nothing behind it.

**Card keeps everything it had** and gains Hotlisted, Hotlist reason (a
choice, Damaged, compared with is and is not), First transaction done, First
purchase done, First repayment done, PIN set and Primary card.

**New Card controls group**, sitting next to Card because it is the same
card. Four channels — Domestic chip, contactless, online, card swipe — each
with the channel itself and its three limits. One row is one channel and one
thing about it: `Domestic online is turned on`, or `Domestic online daily
limit is ₹10,000`. The channel's own on/off is its own row; a limit row only
matches when that limit is turned on. The amount already spent against a
limit is deliberately absent — nobody filters on it. The `onoff` type exists
so the row reads as a sentence instead of "... is Yes".

**Card Events replaced.** Card Issued / Card Activated / Card Loaded / Card
Inactive are gone; ten real ones take their place. Two of them carry
details: Card hotlisted a reason, Card control updated a channel, what
changed, and a rupee amount when what changed is a limit. They read as one
sentence — "Card hotlisted, Damaged", "Card control updated, Domestic
online, turned on", "Card control updated, Domestic online, daily limit
₹10,000". An empty detail means any value and is simply absent from the
sentence.

The detail sets are registered **into `ELIGIBILITY_META` keyed by the event
name**, so every existing attribute path works on them unchanged — the
condition rows, the value widgets, and the Entry event group on Condition
and Branch, which now offers exactly that event's details and nothing else.
A card event with no details resolves nothing and the group stays hidden, as
it always did for Card Events.

**Removed event names clear rather than repoint.** `dcValidEventType` reads
a stored type that its category no longer lists as unset, which is what
blanks the four old names anywhere they were saved while leaving the row in
place. Nothing is pointed at a substitute: Card Loaded and Card Inactive
have no successor and get none. The two sample campaigns that entered on
Card Issued and completed on Card Activated were hand-edited in the seed
data to Virtual card issued and Virtual card activated, which is the one
place a rename was intended.

Verified live, 0 console errors: the Event Type list is exactly the ten new
names with none of the four old ones; PIN set shows no detail block and Card
control updated does; two entry filters read back as "Domestic online is
turned on" and "Domestic online daily limit is ₹10,000"; a Card control
updated entry reads "Card control updated, Domestic online, turned on" on
canvas before and after save/reopen; and the Card Activation Reminder sample
opens on Virtual card issued with the goal Virtual card activated. 153 unit
(13 new), 45 e2e (3 new), clean build. App activity untouched.

## 2026-10-23 (cont'd) — The Campaign Designer's residue removed from the app

`200175e` moved the Campaign Designer out to its own repo, but a few things
it had added to files the manual builder shares survived the removal:

- `DripAgentMessaging` in `graphTypes.ts`
- `AgentMessagingPanel` and its mount at the bottom of the Send form
- `.agent-msg` / `.agent-msg-dl` in `index.css`
- a carry-forward exception in `dcConfirmEditNode` that preserved
  `agentMessaging` across an edit, which existed only to stop that panel
  being wiped
- two comments explaining a rule by what the agent's capability tool needed

All gone. The reducer's rule is back to the simple one it should be: the
form owns every field it renders, its config replaces the old one wholesale,
and a stale value no form owns is a bug rather than a feature. These are
different products and the app should carry nothing of the other one.

Left alone: two mentions of the *propensity* agent in `tokens.css`, which
are about where this app's visual design came from, not the Campaign
Designer.

Verified: 153 unit, 45 e2e, clean build — nothing referenced any of it.

## 2026-10-27 — The entry event stops being a filter, and a milestone offer
is searched rather than listed

**The Entry event group is gone from Condition and Branch.** The event and
its details belong to the entry step, where the manager says who starts; a
later condition or branch does not ask about that same event again. Removing
the group took the whole prop chain with it — `entryEventCategory` and
`entryEventType` threaded from `DripBuilder` through `AddEditDrawer` into
both forms, and `FilterContext` itself, which existed only to carry them.
`resolveEntryEventAttrSource` stays: Entry · Event, the Goal and Wait for
Event still use it to render their own condition rows and card-event
details. It just no longer feeds a filter menu.

**A saved row that was an Entry event filter opens with its what cleared and
stays in place**, keeping whatever comparison and value were typed. Three
paths needed it: a stored `filters` row carrying the retired group, the
legacy `customSource: 'Entry event attribute'` on a Condition, and the
legacy `source` on a Branch, where the arms stay and only the shared what
clears. Nothing is repointed at another group.

**The milestone offer is a search.** Fifty seeded offers make a dropdown
unscannable, so the menu carries one Milestone choice and the offer is
picked by typing — the same shape the app event already uses, with the
offer sitting in the row's own block and the comparison and typed threshold
staying on the row. An empty result says "No offer matches that."; the
closed field shows the offer name and nothing else; and with no offers
configured the Milestone choice is omitted entirely.

Names carry no amount and no day count, asserted by a test rather than
trusted — the check is for digits and for "N days", not the substring
"day", because Birthday Spend Milestone is a legitimate name. Welcome
Milestone, Quarterly Spend Milestone and Annual Fee Waiver Milestone are
kept among the fifty.

A saved offer no longer in the list already cleared the offer and kept the
threshold, from the round that removed the invented spend ladder; that rule
now covers fifty names instead of three. On a Branch the offer is chosen
once by the same search, and each arm keeps its own threshold.

Verified live, 0 console errors: a Condition's what menu lists Account,
Card, Card controls, Customer, Transactions, Milestone, App activity and
Previous message — no Entry event — with exactly one Milestone entry; the
offer search lists 50 and narrows to one on "welcome"; a nonsense query says
no offer matches; the closed field reads "Welcome Milestone"; and Review
reads "Welcome Milestone is at least 100%" before and after save and reopen.
152 unit, 45 e2e, clean build. App activity and the campaign view untouched.

## 2026-10-27 (cont'd) — The campaign view rebuilt: three tabs, a read-only
step panel, and the journey as the funnel

**Three tabs, always.** Basic Details, Campaign, Analytics. Analytics used
to be hidden on a campaign that had never run, which reads as a missing
feature rather than an empty one; it is now always there and says plainly
that the campaign hasn't run yet.

**Basic Details** is the setup read back: name and description, issuer and
whether it applies to all programs or the chosen ones, the control group,
re-entry (not allowed, or allowed after the cool-off that was set), start
and end — or that it starts once approved — the goal, and the two
guardrails, each on or off with the note that they are checked at every step
and a match skips the rest of the journey. When neither is on it says no
exclusion lists are applied.

**Campaign** is the journey, and clicking a step opens it read-only in a
panel beside it. It does not start a new version and does not open the
editor: looking at a live campaign is not the same act as changing one. The
panel is one component shared with Analytics, so the two cannot describe the
same step differently.

**Analytics keeps the journey as the funnel.** Each step carries one count —
how many reached it — and a wait adds how many of those are still sitting
there. A step that divides people writes the split on its arrows and nowhere
else, as a plain count beside the arm's own name ("No 11,344", "Yes 1,333").
A straight arrow carries nothing, because there is no split to describe, and
neither do the arms of a fan-out, where everyone follows every arm and the
full count already sits on each step. The old `23% · 8.4k` edge label is
gone.

Two totals above it: entered with held-back beside it, and the messaged
group's goal result beside the held-back group's. The held-back figure is
illustrative, from the same seeded sequence, at 45-70% of the messaged rate
and floored so it can never tie. The conversion-rate and still-in-sequence
tiles are gone.

**Clicking an arrow follows that path** — everything off it fades to 0.3, and
a short list reads the path from the start, through the chosen arrow, to
where it ends, with each count. It stops at the next fork, where the arrow
stops saying where anyone went. "Whole journey" brings the rest back.

**Two real bugs this surfaced, both only findable in a real browser:**

1. **A read-only card could not be clicked at all.** React Flow drops
   pointer-events on nodes it considers non-selectable, and
   `elementsSelectable` was tied to `editable`. Every click went to the pane
   behind the card. This repo's own notes already listed that gotcha as one
   only real-DOM tests catch, and it caught it again.
2. **The journey opened with its start off-screen.** A zoom floor stopped the
   words disappearing on a long campaign, but `fitView` still CENTRES what
   does not fit, which pushed the first card above the frame. Measured
   rather than guessed: when the content is taller than the frame, the view
   anchors to the top instead. The start card now sits 25px inside the frame
   at 13px type.

**One thing the brief asked for that the app cannot show.** "Open a draft and
confirm Analytics says there is nothing to show yet" — a draft row opens the
*builder*, not the view, which is how a campaign is edited and was out of
scope to change. The never-run state is reachable and verified on a campaign
that does open the view: either PENDING_REVIEW campaign. Flagged rather than
quietly changing navigation to make the check pass.

Verified live on Card Activation Reminder, 0 console errors: three tabs; the
goal, the 10% control group and the guardrail line on Basic Details; a
send's channel, account, template and timing in the panel on Campaign;
Entered 14,323 / held back 1,592 and Reached the goal 5,446 / held back 323
on Analytics; no "%" on any arrow; the No arrow fading the rest and listing
the wait and the next reminder; and "Whole journey" restoring it. 162 unit
(10 new, including the fan-out arm rule the one fan-out campaign is a draft
and cannot demonstrate), 48 e2e (4 new), clean build.

**Four existing e2e tests had to change, and one of them was passing
vacuously.** Three asserted the old view — an Analytics tab absent on a
draft, KPI tiles, the canvas on landing — and were rewritten for the new
one. The fourth is the real lesson: the branch-label overlap regression
tests click a campaign row and measure chip positions, and once the view
landed on Basic Details there were zero chips to measure, so "no two chips
overlap" passed with nothing on screen. They now open the Campaign tab
first, except for the DRAFT row, which goes straight to the builder and has
no tabs at all.

**And one regression I introduced, caught by those same tests**: the inline
`opacity: 1` I put on every edge label to support fading beat
`.dc-branch-label-bare`'s own rule, which is what keeps an unlabeled builder
connector invisible until hover. The inline value is now set only when the
label is actually dimmed.

## 2026-10-28 — Dropdown audit: four gaps found by tracing every path, and
fixed

Traced every select and search control in the app against the real modules
rather than by eye, then confirmed each finding in a browser.

**1. "is between" on a date was a dead end, and it failed silently.** The
worst of the four. `ValueField` renders two inputs for `number + is
between`, but the `date` branch sat *after* it and only ever rendered one
date input, so `value2` could never be filled. Completeness requires both,
so the row was incomplete — and an incomplete row is deliberately ignored,
which meant the campaign saved happily and the filter was dropped from
Review with nothing on screen to say why. Someone sets a date range and gets
a campaign targeting everyone. Affected all ten date attributes. The
between check now runs ahead of the per-type branches and covers both types.

**2. Smart Tag fell through to a free-text box.** There was no
`SMART_TAG_OPTIONS` in this app at all, and `ValueField` had no `smartTag`
branch, so you had to know a tag name and spell it exactly. The real list is
ported from the prototype. A customer can carry several tags, so it is a set
comparison — "is any of" with a checkbox list — not an equality.

**3. Block Codes and MCC said nothing about their format.** `type: 'list'`
also had no branch, so a generic "Value" box. They are genuinely free text
with no catalogue behind them, so the fix is the placeholder the prototype
already used: "Comma-separated codes".

**4. Entry · Event and Wait for Event conditions surfaced nowhere.** Mine,
from the campaign-view round. `dcFiltersOf` answers for `ENTRY_SEGMENT` and
`SPLIT` and returns `[]` for everything else, and I wired the step panel's
"Narrowed by" row and Review's read-back through it. An entry narrowed to
"Transaction Amount is more than 5000" showed nothing in either place. New
`dcEventConditionSentences` reads those conditions through the event's own
resolved entity or locked attribute, and `dcStepSentences` is now the single
entry point both Review and the panel use, so they cannot diverge again.

**Checked and sound**: the fallback channel excludes the primary and clears
its own account/template, the Send channel cascade clears downstream,
single-comparison fields are auto-filled rather than asked, no entity is
defined-but-unreachable, and the eight card events with no details correctly
render no block.

**Left alone, reported rather than fixed**: changing Event Category clears
`eventType` but not the scoping fields, `cardDetails` or `conditions`. They
are hidden by the new category so nothing wrong is visible, but they are
still stored and reappear on switching back. Stale state, not a wrong
answer, and worth its own pass.

Verified live: a date range now keeps both bounds and reads back as
"Statement Due Date is between 2026-10-01 and 2026-10-31"; Smart Tag offers
the three real tags and reads "Smart Tag is any of Dormant 60d"; Block Codes
says "Comma-separated codes"; and an Entry · Event narrowing reads
"Transaction Amount is more than 5000" on Review. 167 unit (5 new), 48 e2e,
clean build.

## 2026-11-25 — The CEP audit's fixes: the goal race, a real submit gate,
and the seeds made to say what they are

A 25-finding audit against Braze/CleverTap/MoEngage/AJO conventions, then
twelve of those findings fixed in two batches. Both batches are in the git
log with their reasoning; `AUDIT.md` carries all 25 with every citation
resolved against the tree and marks what is now closed.

**The race was the real one (C1/C2).** A Send auto-inserted a Goal Check
with zero elapsed time after it, so the check could only ever catch
customers who had converted BEFORE the campaign messaged them, and the last
one in a sequence routed the whole cohort to "Sequence exhausted" before the
final message landed. A Send now auto-inserts a **Wait For Event on the
goal** instead — the primitive already existed, as a timeout-bounded event
listener, and nothing had reached for it here. It exits the moment the
customer converts rather than at the next checkpoint, so nobody receives the
next reminder after converting, and it carries the goal's own conditions so
it means the goal rather than merely the goal's event type. A **Pause** keeps
its Goal Check, and that is the right place for one: time has actually
passed by the time it runs.

**The submit gate (C3).** Node config was checked in exactly one place — the
drawer's own button — so anything reaching the graph by another route was
never re-examined. `dcValidateCampaign` re-checks every reachable node
against the same rule, plus reachability, open slots named by branch,
non-terminal leaves and steps wired past an Exit.

**What the new checks then found in the seed data, which nobody had found by
reading it.** 15 zero-delay checkpoints; DRIP-003's four Conditions using a
retired operator and pointing at a catalogue that no longer exists;
DRIP-004's goal naming an event different from the one its own graph waits
for. The argument for building checks rather than reviewing data, made by
the data.

**Then the labels — 28 of 94 seeded nodes stated something their own
`_config` did not say.** The canvas reads `label`/`meta` off the stored node
while the drawer reads `_config`, two copies of the same facts, and nothing
compared them. Two Conditions read *"Previous step: Clicked?"* over an
outcome of `READ`, with a WhatsApp send before each — and WhatsApp's
vocabulary has no `CLICKED` at all, so the canvas asked a question nothing
behind it could answer. DRIP-003's four milestone checks still read the
invented spend ladder deleted on 2026-10-23 even though their configs had
been migrated, and the existing seed test passed throughout because it only
checked sentences built FROM the config. Twelve sends carried dead channel
or time text in `meta` from before Send grew its own per-fact rows.

`tests/unit/seedLabels.test.ts` rebuilds all 94 with `dcRecomputeLabelMeta`
and requires an exact match. **`_config` is now the source of truth for the
seeds** — the file header used to say the opposite, that `_config` was "a
plausible reconstruction, not a literal inverse of the display text", and
that licence is what let them drift. A label there can now only be changed by
changing the config behind it.

**Import integrity (M9), deliberately not the submit gate.** "nodes is an
object and edges is an array" was the whole check, so a file whose edges
pointed at steps it did not contain imported cleanly and opened as a journey
with arrows into nothing. `graphIntegrityError` rejects that, a node whose
own `id` disagrees with its key (the canvas resolves handles and counts by
`node.id` while edges and layout resolve by key), an unknown type, a dangling
`rootId`, and two edges sharing one id. It is NOT `dcValidateCampaign`: an
import lands as a DRAFT and opens straight in the builder where that gate is
already on screen, so refusing a file for being unfinished would refuse the
normal case. Integrity is what no drawer can repair; completeness is what the
gate already reports.

**Duplicate variant names (M6).** Both Experiment and Branch derived a new
arm's name from the arm COUNT, so A/B/C minus B plus one gave a second C —
two arms with one name on the canvas and on their edge chips, where the name
is the only thing telling them apart. `dcNextVariantLabel`/`dcNextBranchLabel`
name against the names already taken instead.

**Two lazy test fixtures were caught by the new import check and were
genuinely wrong**, not collateral: one carried `nodes: {}` with a rootId
pointing at nothing, and one renamed node KEYS to `dcn*` while leaving each
node's own `id` as `n*` — the exact mismatch that breaks rendering.

**The verification lesson of this round.** The first batch was committed on
316 green unit tests, a clean typecheck and a clean build — and **five e2e
tests were failing the whole time**, because C1 changed the Send auto-insert
contract and H2 restricted what can be spliced mid-chain, and I had updated
only the unit tests. All five were asserting the old contracts correctly;
they are now updated to the new ones. A contract change is not verified by
the suite that was written against the contract you changed.

Verified: 346 unit (316 → 346: 7 rebuilding every seeded label, 13 on import
integrity, 10 on arm naming), 53 e2e (49 + a new `importAndVariants.spec.ts`
driving the three fixes through real clicks — the seeded milestone and
previous-message labels as the canvas actually renders them, adding and
removing Experiment arms, and the Import screen's own error), clean typecheck
(`tsc -p tsconfig.app.json --noEmit`), zero lint errors, clean build, plus
screenshots of both seeded canvases confirming the rebuilt labels and that
blanking the stale Send `meta` lost nothing visible.

## 2026-11-26 — H3: a wait may only mean the goal if its predicate says so

The last of the goal-correctness arc (C1, C2, H4, now H3). A Wait for Event
auto-wired its Yes arm straight to Goal Reached whenever the event *category
and type* matched the goal, ignoring the goal's own conditions. With a goal
of "Transaction, amount is at least ₹5,000", a wait on "Transaction" with no
filters fires on a ₹50 coffee, and every one of those was recorded as a
conversion — the one error analytics can never recover from, since a false
conversion is indistinguishable from a real one afterwards.

**`dcWaitMeetsGoal` compares the whole predicate**: every goal condition
(operators normalised through `dcNormalizeOperator`, so a legacy spelling
still reads as the same comparison, and a single stored `value` reads as a
one-item set, as everything else here does), every scoping field the goal
names, every non-empty card detail. **Equal or narrower qualifies** —
conditions are AND'd, so carrying more than the goal does only ever matches
fewer customers, and everyone matched has met the goal. Broader does not.

A broader wait now gets a **real Goal Check** on its Yes arm instead of an
assumption, with the check's No arm left open: "the event fired but the goal
was not met" is a real outcome and only the author knows what follows it.
Removing that check by hand stays safe — `dcRemoveGoalCheck` rewires to the
No continuation and collects the Goal Reached, so the bad wiring cannot come
back by that route.

**Conservative where it cannot tell.** An operator spelling or value shape it
cannot compare reads as "does not meet the goal", which inserts a check
rather than asserting one. The costs are not symmetric: an unnecessary Goal
Check is visible on the canvas and one click to remove, a false Goal Reached
is silent.

**The validator now checks auto-generated waits too, and that found one of
mine.** `dcGoalWiringIssues` used to skip them, reasoning that
`dcReconcileGoal` keeps them in step with the goal — true in the builder,
false for every graph that never passes through it: seeds, imports, anything
a script migrated. **DRIP-004's second checkpoint was exactly that.** The C1
migration in `8b2a169` converted it into a wait built from the goal as it
stood *before* the same batch corrected that goal, so the two edits never saw
each other: it listened for `Transaction` while exiting to Goal Reached under
a goal of `Outcome Issuance`, recording any purchase as a reward redemption.
Corrected to the event the conversion should have produced. The lesson is the
general one — a migration and a correction applied in the same batch need to
be ordered against each other, and an exemption justified by "the builder
keeps this in sync" is worth nothing for data that never enters the builder.

**Left alone deliberately:** the statusAttr branch (EMI's New Status) already
inserts a Goal Check rather than auto-wiring, which is safe whatever the
predicate, and it preserves a distinction worth keeping — "resolved, but not
to the goal outcome" is not the same as "never resolved".

Verified: 366 unit (346 → 366, a new `goalPredicate.test.ts` covering the
predicate comparison, what the builder wires in each case, and the validator
on an existing graph), 54 e2e (a new one building a broader wait through the
real drawer, seeing the Goal Check appear, then building the same wait
narrowed to the goal and seeing it exit straight to Goal Reached), clean
typecheck, zero lint errors, plus a screenshot of the resulting canvas.

## 2026-11-26 (cont'd) — M7/M8: the submit gate becomes one list, and a
campaign can no longer be addressed to nobody or already finished

**One gate, one list.** Name and issuer were checked in a ternary chain
inside `DripBuilder`'s own render while everything else went through
`dcValidateCampaign` — the same split brain C3 fixed for node config, where
one rule lives in the gate and another in a component and the two drift the
moment either moves. `dcValidateSetup` is now part of the same validator, so
anything the gate refuses comes from one place and the banner names all of it
the same way.

**What it refuses now** (M7): a missing name or issuer; an issuer with no
programs and the all-programs toggle off; a control group that is not a whole
number between 0 and 50; an end date before the start, or already past.

**A start date in the past is deliberately not flagged.** Editing a campaign
that began last month is the ordinary case and the builder cannot tell it
apart from a typo. Timezones are untouched for the reason the audit raised
them: this app has no timezone model, a date is a bare calendar day, and
comparing the strings is exactly as precise as the data is.

**M8 — a campaign whose entry already achieves its goal.** Refused, judged by
the same `dcEventMeetsGoal` the waits use (renamed from `dcWaitMeetsGoal`
when it gained this second reader). One comparison covers both halves the
audit asked for: it is a predicate test, not a name match, so an entry
carrying the goal's own conditions is caught too, and a BROADER entry is
correctly allowed — entering on any transaction while aiming for one over
₹5,000 is a real campaign. It blocks rather than warns because there is no
honest reading of a funnel that reads 100% on arrival: no message in the
campaign can have caused anything.

**Finding it in our own test suite.** The programs check failed two existing
e2e tests immediately — every wizard flow in the suite picked an issuer and
stopped there, so every campaign they built reached nobody. The tests were
right about the old behaviour and wrong about what a complete setup is; they
now answer it, one of them by picking a real program and the other by the
toggle, so both routes are exercised.

**The seeds are held to these rules too**, which is what a fixture should
mean. All six named an issuer and listed no programs; they are marked as
applying to all programs, which is what an issuer-wide demo campaign is.

**Not guessed at:** `onEnd: 'drain' | 'exitAll'` — whether customers
mid-journey finish or are dropped when a campaign ends. Letting them finish
is the industry default; a hard stop is right when an offer legally expires.
Both are defensible, so it stays a decision rather than an invention, next to
H6's journey key.

Verified: 388 unit (366 → 388, a new `setupValidation.test.ts` covering scope,
the control group, the dates and the entry-equals-goal rule in all its
shapes), 56 e2e (2 new: submit refused for a campaign addressed to no
programs and then accepted once a program is picked, and refused for an entry
event that is the goal event), clean typecheck, zero lint errors.

## 2026-11-26 (cont'd) — M1: an edge means something, separately from what
it says. And the end date is a hard stop

**The end-of-campaign rule, decided rather than invented:** at the end date
the campaign stops, and anyone part-way through the journey stops with it.
No `onEnd` field, because there is one behaviour — it is stated on Basic
Details under the dates, and in the campaign's own read-back, since a reader
cannot infer it from a date. (The date comparison also learnt that these
fields are `datetime-local`, not `date`: "already passed" is judged on whole
calendar days, never because a time of day has gone by.)

**M1 — `port`.** Branch polarity was stored only as display text. `'Yes'` /
`'No'` / `'Anything else'` *were* the wiring, read by three different things:
`dcRemoveGoalCheck` found its arms with `=== 'Yes'`, reconcile matched the
catch-all by its label, and analytics decided a fork was a yes/no pair with a
regex. So an import writing `"yes"`, or anyone renaming an arm, silently
re-routed the campaign.

`port` (next · yes · no · event · timeout · branch · else) is now written on
every edge the builder creates and carried by all 88 seeded edges, and
`branchLabel` is display only. `dcPortOf` derives a port for edges written
before it existed, **case-insensitively** — the audit's own `"yes"` example
now routes correctly rather than flipping. An unknown port is refused at
import.

**The regex was not merely fragile — it was already wrong in our own data.**
An Experiment's allocation was parsed back out of the edge label with
`/\((\d+)%\)/`, so what a campaign *reported* depended on how its arms
happened to be WRITTEN. DRIP-002's arms read `"50% WhatsApp"` — no
parentheses — so its configured 50/50 matched nothing and the campaign was
reported on a random split, while DRIP-006's `"WhatsApp-first (60%)"` matched
and was honoured. Two experiments in one product going down two code paths
for the same configured thing. Allocation now comes from the owning node's
`branches[]` matched by `branchId` — which neither seeded experiment actually
carried, and both now do. Verified in the browser: DRIP-002's arms read
`SMS (50%) 4,468` and `WhatsApp (50%) 4,468` off 8,936 reached.

**Ports are derived from meaning, not from the label, which is why a Wait's
arms are `event`/`timeout` while the canvas still reads Yes/No.** The audit
also wanted those words changed to "Event received" / "Timed out". Not done,
deliberately: it is now a pure copy decision with no routing consequence,
which is the whole point of separating the two. Doing it would churn every
seed label and several e2e assertions for a cosmetic choice.

**A process note on the mechanical rewrite.** The 26 edge-creation sites were
ported by a scripted replace, and reading every assignment back in context
afterwards caught one that was wrong: a hand-added Goal Check's No arm had
picked up `timeout` from a pattern meant for waits. A global replace is a
fine way to do the typing and a bad way to decide the meaning.

Verified: 404 unit (388 → 404, a new `ports.test.ts` covering derivation
including the lower-case import case, that every builder-created edge carries
a port, that renaming an arm or a catch-all cannot re-route or delete it, the
two seeded allocations, and that every seeded edge states what it means), 56
e2e, clean typecheck, zero lint errors, plus the analytics screenshot above.

## 2026-11-26 (cont'd) — The delay leaves Send, a wait's arms say what they
are, and an Exit says what it ends

Three things, and the first was only possible because of the last round.

**Wait for Event's arms read "Event received" / "Timed out"** instead of
Yes/No, on the canvas and in all 33 seeded edges. A pure copy change — which
is exactly the point of M1: the ports already carried the meaning, so the
words could move without touching a single route. The tests that broke were
the ones finding edges by `branchLabel === 'Yes'`, the very anti-pattern M1
exists to remove; they look up by port now.

**M3 — the delay leaves Send.** "Relative" timing held a duration and a unit,
which is a wait nothing can see: not a step on the canvas, not modelled by
analytics, and — the reason it matters after C1 — not listening for the goal,
so a customer who converted during those three days was messaged anyway. C1's
own defect wearing a different hat. A Send now offers a time of day or "as
soon as they reach this step"; a gap is a Wait step, which is visible,
counted, and stops when the goal is reached. The form says so where the delay
used to be.

Next-occurrence is **stated rather than modelled** ("if that time has already
passed, it sends the next day"), and there is no timezone field, because this
app has no timezone model and inventing one here would be a claim the rest of
the product cannot keep — the same call as the dates in M7.

**The migration cost nothing, which is what made this cheap**: all 20 seeded
Sends held `relativeDuration: 0`, which always meant exactly "immediate". A
legacy send with a *positive* delay is still rendered honestly and named by
the submit gate with what to do instead — not migrated, because where the
Wait goes changes the shape of the journey and that is the author's call.

`dcSendTimingOf` is the one answer to "when does this send", read by the
drawer, the canvas and the step panel. The last two had drifted into separate
formats, which is why one seed read "Immediately after previous step" on the
canvas and "0 days after Previous Step" in the panel.

**M5 — what an Exit ends.** An Exit ends the path it is on, and the run is
over once every path has ended; Goal Reached ends the whole run, since the
customer has done the thing the campaign was for. Stated in each drawer, not
offered as a `terminalScope` setting — for the same reason `onEnd` has none:
there is one defensible behaviour each, and a toggle would only add a way to
get it wrong. It also gives re-entry the definition of "finished" it always
depended on and never had.

**A counting correction worth recording:** the running total reported to the
user last round ("17 of 25") was two ahead of the facts — 15 were closed at
that point. It is 17 now, with every Critical and every Medium closed.

Verified: 413 unit (404 → 413, a new `sendDelay.test.ts`), 56 e2e (1 new
driving the Send drawer: two timing options, the next-occurrence sentence, no
number inputs, and the card reading "As soon as they reach this step"), clean
typecheck, zero lint errors, plus screenshots of the renamed arms and the step
panel.

## 2026-11-26 (cont'd) — H6 answered by production: a run is per account.
Quiet hours built; re-entry left alone

Three open questions went to the user. Two came back as decisions and one
came back as "not sure — I think quibbler / ironbank send only on account
basis", which was a lead to check rather than a decision to make.

**H6 — a journey run is keyed to the ACCOUNT. Verified in `quibbler`, not
assumed:**
- `nudge_subscription` carries a unique constraint on `(account_id,
  nudge_dfn_id)` — one subscription per account per nudge, enforced by the
  database.
- `NudgeSubscriptionV2` is `id`, `nudgeIdentifier`, **`accountId`**,
  placeholders, timestamps. No customer id, no card id.
- `NudgeCommunicationData` carries `accountId`, `email`, `mobileNumber`.
  Again no customer or card anywhere in the path.

So **no `journeyKey` field was added**, and the question the audit framed as
a design choice turned out not to be one. Offering customer/account/card
would advertise three answers where production can deliver exactly one. The
rule is stated instead, on the campaign read-back beside Re-entry, because it
settles a real case: a customer with two cards on one account goes through a
card-issued campaign **once, not twice** — which is precisely what DRIP-001
and DRIP-006 do, both starting on "Virtual card issued".

**H5 — left as is, by decision.** Once per account ever; no warning, no
change of default. The consequence is written down rather than hidden: a
campaign set to repeat monthly with re-entry off reaches each account in its
first month only, and DRIP-004 is configured exactly that way.

**H7 — quiet hours, and only quiet hours.** `guardrails.quietHours` is
`{ enabled, start, end, behavior }`, on by default at 21:00–09:00 with
`defer`, beside the two lists that are also on by default. TRAI allows
promotional messages between 9am and 9pm, so for an Indian issuer this is a
rule rather than a preference. A window crossing midnight is the ordinary
case. `behavior` says what happens to a message due inside it — wait and send
when it lifts, or skip — and the drawer states the trade-off in those words:
waiting delivers late, skipping means that customer never gets that one, the
journey carries on either way. The gate refuses missing times, and a start
equal to its end, which would block every hour rather than none.

Frequency capping, pre-send re-checks, per-channel consent, throttling and
cross-campaign holdout were deferred by the same decision, not forgotten.

**No timezone field, for the third time in this audit** (dates, send timing,
now quiet hours). The app has no timezone model and one here would be a claim
the rest of the product cannot keep.

**`dcQuietHoursSentence` is written once** and read by Review and the
campaign read-back, so the two cannot describe the same window differently —
the exact drift the send-timing line had for months.

Verified: 423 unit (413 → 423), 58 e2e (2 new: the Send timing drawer and a
full quiet-hours pass through Guardrails, Review, submit and the campaign's
read-back), clean typecheck, zero lint errors, clean build.

## 2026-11-26 (cont'd) — the five Lows, and the audit closes

**L1 — copy that had stopped being true.** Goal Check's one-line description
said "system-generated, not addable" *in the picker that offers it*, under a
comment claiming it is "never shown in the Add Step picker"; both predate the
2026-10-12 round that made it addable. Entry · Audience called itself a
"cohort snapshot" when it can run on a repeating schedule. Three file headers
still described a three- or four-step flow that has been five steps since
Guardrails landed.

**L2 — the rail contradicted the page.** Goal Definition says "not every
campaign needs one", and the stepper marked it unfinished without one.
"Complete" means nothing on that step blocks submission, and a goal never
does, so it is always complete now.

**L3 — fixed by checking rather than blocking.** Removing a Goal Reached
exit reverts its arm to an open slot, and the picker then offers anything,
including a Send on the path where the customer has already converted. The
audit suggested restricting the arm to terminal steps; that would refuse a
legitimate campaign, because "you've earned it" is a real message to send
there. What must not pass quietly is the path never arriving at Goal Reached
— then nobody who took it is counted as converted and the campaign
under-reports its own success with nothing on screen to explain why. The gate
walks each Goal Check's Yes arm and says so.

**L4 — "New Status = undefined?"** A goal condition can match a set of
statuses, stored in `values`; the auto-built Goal Check read `.value` alone.
`dcConditionValueText` renders the value side once, for both the check and
the exit beneath it: "Successful or Partially Successful".

**L5 — checked in quibbler, deliberately not built.** Nothing in the nudge
engine distinguishes an entry-time value from a live one: `asOf`,
`pointInTime`, `atEntry`, `entryTime` and `snapshot` return nothing across
`nudges-core/src/main`. `ConfigBasedEligibility` is entity + attribute +
value + filter, and the filters are plain comparisons. The only time-shaped
concepts are `OfferCycle` (CURRENT/PREVIOUS) and `CurrentDiffFilter` ("within
N days"), **both relative to now**. A `valueAt: 'entry' | 'evaluation'`
control would let an author state an intent the engine cannot honour — the
same reason `journeyKey` was not added for H6. It stays a documented
limitation, and it is a backend capability question rather than a builder
one.

**The audit is closed: 25 of 25.** 22 fixed; three closed by answer rather
than by code — H5 (leave re-entry as it is), H6 (a run is per account, so
there is nothing to make configurable) and L5. Deferred by decision, and the
natural next pieces: the rest of H7's guardrails (frequency capping, pre-send
re-checks, consent, throttling, cross-campaign holdout) and M6's variant
assignment unit and stickiness.

**The pattern worth keeping from this whole run:** three of the audit's
prescribed fixes would have added a control to the builder — `journeyKey`,
`valueAt`, and a configurable `onEnd` — and in all three cases checking the
real system first, or asking, turned a "build a setting" into "state the one
behaviour". A setting is a promise that every option works.

Verified: 432 unit (423 → 432), 58 e2e, clean typecheck, zero lint errors,
clean build.

## 2026-11-26 (cont'd) — Commit 1 of the goal rework: conversion comes off
the canvas

The audit's C1/C2 fix made a Send grow a Wait listening for the goal. That
shrank the race but could not close it: a node only evaluates where it sits,
so an account that converted while sitting in a Pause, or on a parallel path,
went unnoticed until it reached the next wait. Conversion is a property of
the campaign, not of a position in it.

**Gone from the canvas:** the Wait a Send auto-inserted, the Goal Check a
Pause auto-inserted, the goal shortcut a Wait for Event got when its
predicate met the goal (the wiring half of H3), **and Goal Reached as a node
type**. Exit is just "End journey". With them went `dcGoalWiringIssues`, the
goal half of `dcReconcileGoal` (H4), and L3's Yes-arm rule — all of which
existed to keep a drawn goal honest.

**Kept, and worth being clear why:** the outcome Condition after a
multi-outcome wait. EMI_STATUS_CHANGED fires the same event for Successful,
Failed, Expired and Cancelled, so "it happened" is not an answer — that was
never about the goal. `dcEventMeetsGoal` also stays: M8 still asks it of an
Entry · Event, because a campaign whose entry already satisfies its goal
measures nothing.

**Goal Check survives as a hand-added step, gated.** With exit on conversion
on, an account that converts has already left, so the check could only answer
No — the tile is offered and visibly disabled with that reason. **It is
unreachable through the UI in this commit**, because the switch itself lands
with the Goal step's settings next. Its behaviour is held by reducer tests
meanwhile, and its e2e interaction coverage comes back when the toggle does.

**The seeds were hand-cleaned, not migrated.** All six are ours, and we know
what each step was for: a Wait that existed only to listen for the goal
became a plain Wait of the same length. DRIP-001 went from 13 nodes to 8 and
is now a straight line — Send, wait 3 days, Send, wait 4 days, Send, wait 3
days, End journey — which is exactly how someone would build it today. The
alternative, keeping every goal-guarding Wait with a dead "Yes → End" arm,
would have left all six demo campaigns carrying scar tissue.

**Imported files get the cautious rule instead** (`migrateGoal.ts`), because
there we cannot know intent: Goal Check removed and its No path reconnected,
Goal Reached converted to End journey in place, nothing else touched. It runs
BEFORE the import integrity check — a file written against the old model
carries GOAL_EXIT, which is no longer a kind of step, so checking first would
reject it for being old. The real designer fixture goes from 28 nodes to 16,
all twelve removed being Goal Check / Goal Reached pairs, and the migration
reports what it changed rather than restructuring someone's campaign in
silence.

**Analytics conversion became a campaign-level count** rather than arrivals
at a Goal Reached node, drawn independently for treatment and control. Credit
to the last message, and counting where people converted, is the next piece;
this is the total both have to add up to. One test was passing for the wrong
reason and is now honest: it asserted the held-back group ALWAYS converts
lower, which is exactly the guarantee H8 removed.

Verified: 414 unit, 57 e2e, clean typecheck, zero lint errors, clean build,
plus a screenshot of the migrated DRIP-001.

## 2026-11-26 (cont'd) — Commit 2: the Goal step says what a conversion is

With conversion off the canvas, the two things a Goal Check used to imply
have to be said somewhere.

**Conversion window**, measured from entry, suggested ONCE when a goal first
gets an event and never recomputed. The suggestion is the waiting time along
the longest branch — Waits and Wait-for-Event timeouts; Sends take no time of
their own since the delay moved out of them — plus a three-day buffer. A
figure that silently changed as the canvas was edited would be worse than one
the author can see and correct, which is why it is a suggestion and not a
derived value. `dcJourneyLengthDays` guards against a graph that loops rather
than assuming it cannot.

**"Stop messaging customers once they convert"**, on by default, with the
sub-line that says the thing that actually changed: *checked wherever they
are in the journey, not just at a step that asks*.

**One sentence, three readers.** `dcConversionSentence` is written once and
read by the Goal step, Review and the campaign's details view: "A conversion
is the first Virtual card activated by the same account after it enters,
within 21 days. The held-back group is measured the same way." Three places
describing the same rule in three ways is how the send-timing line drifted
for months.

**The end date versus the window**, the one case where the two could
contradict each other: the end date stops messages, and the window still
decides what counts. An account that entered before the end date keeps its
own window, and the held-back group is measured the same way, so a late
entrant is not judged on a shorter clock than an early one. Said in one line
on the campaign view, and only when there is an end date to qualify.

**The gate refuses a goal with no usable window**, because a goal that counts
nothing is not a goal. `dcValidateSetup` now takes the goal for that reason,
and the seeds are held to it like everything else.

Verified: 428 unit (414 → 428), 58 e2e (1 new, driving the window from the
suggestion through an edit to Review and the saved campaign), clean
typecheck, zero lint errors, plus a screenshot of the Goal step.

## 2026-11-26 (cont'd) — Commit 3: the contradiction is resolved where it
is made, and one place lists what stops a send

**A Goal Check and exit-on-conversion contradict each other.** Anyone who
converts has already left, so the check's Yes arm is a path nobody takes: the
campaign reads as though it branches on conversion and does not. The submit
gate blocks it, naming the step it follows — *"The Goal Check after
'Reminder 1' can never fire while customers exit on conversion"* — and
carrying the node id so the UI can jump to it.

**But the gate is the wrong place to find out.** The switch is on the Goal
step, two steps earlier, so turning it on offers the fix right there: *"This
campaign has 1 Goal Check step. It cannot fire while customers exit on
conversion… Remove it."* Removing keeps whatever was under each check's No
arm, exactly as removing it from the canvas would — the `dcReconcileGoal`
pattern, offered rather than done silently.

**"Checked before every message"** on Guardrails, read-only. Four separate
settings decide whether a given message actually goes out, and they live on
three different steps, so the one place that answers *what can stop this
send?* lists them rather than owning them: conversion, the exclusion lists,
opt-outs, quiet hours.

**A copy bug caught in the screenshot, not the tests.** That list read "Not
checked — this campaign keeps messaging after conversion" for a campaign with
**no goal at all**, which is a different thing entirely: nothing counts as a
conversion there. Three states, not two.

Verified: 433 unit (428 → 433), 59 e2e (1 new, driving the whole clash: exit
off so a Goal Check can be added, the check added, exit back on, the offer
appearing, the removal, and the canvas afterwards), clean typecheck, zero
lint errors, clean build.

## 2026-11-26 (cont'd) — Commit 4: where the conversions came from

The campaign total is one number. These are the two breakdowns a reader
actually asks for, and they are worded as **different claims on purpose**:

- **A Send is CREDITED with conversions** — it was the last message those
  accounts received before converting. Not that it caused them.
- **A wait is where people WERE** when it happened — "converted while here",
  which is not a claim about that step at all.

**Last-touch, computed from counts already walked.** A Send's pool is the
people who reached it and did not go on to receive another message; reaching
a later Send moves the credit forward. `downstreamSendCount` walks past waits
and conditions and stops at the first Send on each path. The shares sum to
the campaign total by construction, with the remainder going to the largest
pool rather than being dropped.

**An honest consequence worth knowing before anyone reads the numbers**: on a
linear chain where nearly everyone receives all three messages, nearly
everyone's *last* message is the third one, so the final Send carries most of
the credit. That is what last-touch means, not a bug in the model.

**"Converted while here" is only counted when exit on conversion is on.**
With it off nobody leaves at the moment of conversion, so there is no "here"
to name — and the map stays empty rather than inventing a step.

**Both groups on one clock.** The note under the totals says the window, both
rates and the difference **with its sign**: "Measured over 13 days from
entry, for both groups. 29.8% of those messaged converted, against 12.1% of
those held back, 17.7 points higher." A negative result reads "points LOWER",
because "uplift: -2.1pp" is a number people read as a success out of habit.
The tile is "Converted", not "Reached the goal" — it is a count within a
window now, not arrivals at a node.

Verified: 444 unit (433 → 444), 59 e2e, clean typecheck, zero lint errors,
clean build, plus a screenshot of the funnel.

## 2026-11-26 (cont'd) — Commit 5: the decisions written down, and what the
engine still has to confirm

**`AUDIT.md` gained a decisions table for the rework**, because several of
its own findings were closed by code that has since been deleted and a reader
coming to it cold would otherwise be misled: H3's wiring half, H4's goal
reconcile, L3's Yes-arm rule, and L4's defect — the label that printed
"undefined" was built by code that no longer exists. They stay marked fixed:
they were, and then the ground moved. H3's predicate comparison survives,
because M8 still asks it of an Entry · Event.

**`QUIBBLER-REQUIREMENTS.md`** is the note for whoever owns the nudge engine.
One question first — **does the dispatch path re-check eligibility before
sending a queued message?** — because everything else depends on it.
`NudgeCommunicationData` rows queue with `dispatched = false` and a cron
picks them up, which is the right shape for a pre-dispatch check, but whether
the check happens could not be established from reading the repo.
Cancelling on the event is explicitly optional, and **no UI depends on it**.

**The wording was swept to match what can be promised**: "receives no further
messages from this campaign" everywhere, never "removed the moment they
convert". The weaker claim is true whether the engine cancels a queued
message or merely declines to send it when its turn comes. The comment on
`exitOnConversion` says why, so the next person does not quietly strengthen
it.

That closes the five-commit rework. **Still open, and deliberately:** several
goal events any of which counts as a conversion; the rest of H7's guardrails
(frequency capping, pre-send re-checks, per-channel consent, throttling,
cross-campaign holdout); and M6's variant assignment unit and stickiness.

## 2026-11-26 (cont'd) — "Counting conversions" was one heading over two
unrelated settings

Direct feedback: *"this counting conversions ux and concept is not at all
clear to me"*. It was not, and the fault was the grouping.

**The window changes a number in a report. The toggle changes who gets
messaged.** Both sat under one heading called "Counting conversions", so each
read as the other's kind of thing — the toggle looked like a reporting
option, and the window looked like it might stop messages. Split into **What
counts as a conversion** and **While the campaign runs**, which is the shape
the user picked from three options.

**And the copy never said WHY a window exists.** It explained how it is
measured and where the number came from, which is the mechanics, not the
point. It now leads with the reason: someone who converts months after a
one-week campaign probably was not nudged by it, and counting them would let
the campaign claim credit it did not earn.

**The note is written against the real journey** (`dcWindowNote`), so it
reads "This journey runs about 10 days, so that covers it with room after the
last message." And it catches the case that is actually a mistake: **a window
SHORTER than the journey**, where the last message goes out after the clock
has stopped and a conversion it caused is never counted.

**A follow-up question — "so it is primarily for analytics and attribution"
— found a real bug in the engine note.** `QUIBBLER-REQUIREMENTS.md` said a
message should be held back when the account "has already converted **and**
the conversion happened within the conversion window". That couples the two:
it would have an account that converted outside the window keep receiving
reminders. The window is attribution only. Corrected in both places it
appeared, and the UI now says it outright: *"This affects reporting only. It
does not change who gets messaged."*

**An infrastructure note worth keeping:** the e2e suite started failing in
bulk with `page.goto: net::ERR_ABORTED` — 2 failures, then 8, then 15, with
no code change between runs. Not the app: Playwright's `webServer` was
racing its own vite startup on repeat runs. Starting one server first and
letting `reuseExistingServer` pick it up returns the suite to 59/59. Worth
reaching for before debugging a "failure" that moves every run.

Verified: 450 unit (444 → 450), 59 e2e, clean typecheck, zero lint errors.

## 2026-12-01 — Converting always stops the messages; the switch is gone

Phase 1 has one behaviour: a customer who converts gets no further messages.
"Stop messaging once they convert" is no longer a toggle on the Goal step,
just a stated line. Same reasoning as `onEnd`, `journeyKey` and `valueAt`:
one defensible behaviour, so no setting.

**Goal Check left the Add Step picker with it.** With exit always on, its
Yes arm is a path nobody takes. The type stays, so a campaign saved with
one still opens. The submit gate still names it, and the Goal step still
offers to remove it. Same treatment as `guardrails.npa`.

**`exitOnConversion` stays on the model but nothing reads it.** Ingest
writes `true` whatever the file says. Analytics, the gate, Review and the
campaign view all behave as on.

**DRIP-007** was the one seed with exit off and a Goal Check. The check and
its Yes-arm Exit are removed, and the wait now leads straight to the last
nudge.

Verified: 518 unit, 64 e2e, clean typecheck, zero lint errors (the two
stale memo-dependency warnings in `DripBuilder` went with the Goal Check
gating), clean build.

## 2026-12-01 (cont'd) — Smart Tag joins Phase 1, on the entry step only

Account Smart Tag is the seventeenth Phase-1 attribute: sixteen picker
entries, since Transactions covers two. It is how a campaign gets an
audience "as it was at entry", because every other filter reads current
data.

**Entry only** (`ENTRY_ONLY_FIELDS` in `dcFilterOptionGroups`, passed as
`atEntry` from Entry · Audience). A tag fixes who the campaign is for. On a
Condition or Branch it either repeats what entry settled, or, for a tag
operations rebuild on a schedule, reads a different list. This is the
reverse of Previous message, which is never at entry. It applies to Card's
Smart Tag too.

The PRD also now proposes re-checking the entry's filters before every
send, so someone who stops qualifying without converting leaves as "no
longer eligible". It is written as a proposal for engineering to push back
on. Nothing in the prototype models it.

Verified: 519 unit, 64 e2e, clean typecheck, clean build.

## 2026-12-15 — Aligned to ironbank-face

The app now follows ironbank-face's live pages (nudgesV2, communication-template, offers, customEvents), the same as the main prototype. All of it is in `src/ibface.css`, imported after `index.css`. Every rule is scoped under `#root` so it outranks the component stylesheets, which load later and redeclare `.btn`, `.badge` and `.f-input`.

- **Tokens:** one blue (#0A66EF), ironbank-face's greys, and the system font. Inter is no longer loaded.
- **Tables:** #F2F4F7 header band, 11px uppercase #8492A6 headers, 14px #425466 cells, no row hover, 16px corners.
- **Status pills:** Draft is orange and Scheduled amber, with new `draft`/`scheduled` classes in `statusMeta.ts`. The view header uses the 32px pill with a dot.
- **Buttons:** #0A66EF primary with 10px corners; secondary has a #DCDCDC border and #344054 text.
- **Lists:**
  - No subtitle.
  - Filters are pills.
  - The search box and the create button sit at the right end of the filter row.
  - "Clear Filters" is a text link.
- **Campaign view:**
  - Header: a breadcrumb, then the name with the status pill and a ⋯ menu holding Edit (new version) and Terminate. `app-flow.spec.ts` now opens that menu first.
  - Basic Details uses 18px section titles with a rule, and labels above values.
- **Wizard:** 44px step rings, green when done.

Verified: 519 unit, 64 e2e, clean build.
