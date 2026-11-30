# Drip Campaigns — Phase 1

Nov 30, 2026 · @Hyperface Product

Phase 1 delivers the complete campaign builder with a reduced set of targeting attributes: 15 of the 68 currently in the prototype. The builder ships in full. The attribute list is reduced because every attribute offered in the builder is a commitment the warehouse must support.

## Scope

The builder is in scope in full. The attribute list is reduced.

|  | Phase 1 |
| --- | --- |
| The builder — steps, canvas, goal, guardrails, analytics | **All of it** |
| Targeting attributes | **15**, down from the 68 the prototype shows |
| Campaign states | Draft · Scheduled · Active · Expired · Terminated |
| Approval | None. Submit schedules the campaign |
| What a campaign does | Sends messages. It does not change anything about a customer |

Rationale for reducing the attributes rather than the builder: an attribute offered in the builder is a commitment the warehouse must support. A campaign manager who filters on an unsupported attribute and receives an empty audience has been misled by the product. A campaign manager who cannot find that attribute has only been constrained by it.

Phase 1 therefore retains every attribute required by a campaign type in scope, and no others.

## How a campaign is built

Five steps, in order. You can go back to any of them before you submit.

1. **Basic Details** — name, issuer and programmes, the scope it runs in, the control group, re-entry, start and end dates.
2. **Goal** — what counts as a conversion, how long it counts for, and whether converting stops the messages.
3. **Builder** — the journey itself, on a canvas.
4. **Guardrails** — exclusion lists and quiet hours.
5. **Review** — the whole campaign read back in words, then Save as Draft or Submit.

### Campaign-level scope

Three settings on Basic Details, rather than repeated on every filter that needs them.

| Setting | What it does |
| --- | --- |
| Journey + Batch | Where the audience comes from. The journey hands over a batch, and filters only narrow it |
| Offer | Which milestone the campaign is about. Every milestone check asks about this one |

This is why Phase 1 does not wait for a complete warehouse: for most campaigns the audience arrives already defined, and the filters narrow it rather than build it.

### Step types

| Step | What it does | Paths out |
| --- | --- | --- |
| **Entry · Audience** | Who starts, as a set of filters. Can repeat on a schedule | one |
| **Entry · Event** | Who starts, as something a customer did | one |
| **Send** | One message, on one channel, with an optional fallback channel | one |
| **Wait** | Hold for a set time | one |
| **Wait for Event** | Hold until something happens, or give up after a timeout | the event happened · timed out |
| **Condition** | Ask a yes/no question | yes · no |
| **Branch** | Ask one question with several answers | one per answer · anything else |
| **Experiment** | Split the audience by percentage to compare variants | one per variant |
| **Goal Check** | Ask whether this customer has converted. Only available when converting does not stop messages | yes · no |
| **Exit** | End the journey, with a reason | none |

A Send carries no delay of its own. A gap before a message is a Wait, so the canvas shows it and the reader can count the days.

### After Submit

Submit puts the campaign into Scheduled. There is no approval step: the checks at Submit are the gate.

| State | What it means | How it gets there |
| --- | --- | --- |
| Draft | Still being built. Nobody is in it | Saved without submitting |
| Scheduled | Accepted, waiting for its start date | Submit |
| Active | Running. Customers are entering and moving through it | Its start date arrives |
| Expired | Over. Nobody new enters, nobody is left inside | Its end date passes |
| Terminated | Ended early by hand. Everyone inside was taken out | Someone terminates it |

There is **no pause**. A campaign runs until its end date passes or someone terminates it. **Terminate** is for a real incident and cannot be undone, so it asks before it acts. **Maker-checker comes later**, and slots in between Submit and Scheduled without changing any of these states.

## Targeting attributes

Fifteen attributes. Each is included because a campaign type in scope requires it.

| Subject | Attribute | Type | System | Source |
| --- | --- | --- | --- | --- |
| Account | Status | select | ironbank | `credit_account.status` |
| Account | Current OS amount | number · rupees | ironbank | `credit_account` current balance |
| Account | Utilisation | number · percent | ironbank | derived: outstanding ÷ `approved_credit_limit` |
| Account | DPD | number · days | ironbank | **new** — not held as a field today |
| Account | Statement generated on *(bill date)* | date | ironbank | `cms_db.credit_account.last_statement_generated_on` |
| Account | Statement Due Date | date | ironbank | `cms_db.credit_account.last_statement_due_on` |
| Card | Status | select | ironbank | `card.status` |
| Card | Card Type | select | ironbank | `card.card_type` |
| Card | Is Ever Activated | bool | ironbank | `card.is_ever_activated` |
| Rewards | Available points | number · points | ironbank | **new** — aggregate of `rewards_ledger` |
| Rewards | Points expiring by | date | ironbank | **new** — from ledger expiry entries |
| Transactions | Transaction count | lookback | ironbank | **new** — aggregate of `transaction` over a window |
| Transactions | Transaction value | lookback | ironbank | **new** — aggregate of `transaction` over a window |
| Offer | Milestone progress | number · percent | doraemon | per-account offer state, already on an API |
| Previous message | Outcome | multiSelect | quibbler | per-channel delivery status trackers |

**New** marks the five that need building. The underlying data exists in every case — reward points are in the ledger, transactions are in the transaction table — but the aggregate or derived value the filter needs does not, so the warehouse has to produce it. DPD is the exception: it is not held as a field anywhere today and has to be computed from the billing cycle.

### Operators by attribute type

No attribute defines its own operators. This is what makes the list inexpensive to extend: a new attribute selects a type and inherits its operators.

| Type | Comparisons |
| --- | --- |
| select | is · is not |
| multiSelect | is any of · is none of |
| bool | is |
| number | at least · at most · between |
| date | before · after · within the last N days · within the next N days |
| lookback | at least · at most, over N days |
| tag | is any of |

N is a free-form number of days. Since the warehouse is being specified as part of this work, the choice is open, and "no spend in 3 months" requires it.

### Event conditions

A separate, smaller vocabulary. These describe the event rather than the customer, and are used by Entry · Event and by the goal.

| Event | Condition | Type |
| --- | --- | --- |
| Transaction | EMI Eligible | bool |
| Transaction | Transaction Amount | number · rupees |
| EMI status changed | New Status | select |

Transaction Amount is included for the goal rather than for targeting: a goal of "made a transaction" with no amount condition counts a low-value transaction as a conversion.

## Campaign types in scope

The attribute list above was derived from these three types, not chosen in advance.

### 1. Card activation

A card is issued, and the customer is prompted to activate it.

```
Entry · Event    Virtual card issued
Send             Welcome + activate
Wait             3 days
Send             Reminder
Wait             4 days
Send             Final reminder
Exit

Goal             Virtual card activated · stop messaging on conversion
```

**Requires almost no attributes.** Entry is an event and the goal is an event, so no attribute lookup is needed. An audience-driven variant — all customers holding an unactivated card — requires Card Status and Is Ever Activated.

### 2. Milestone push

The customer spends a target amount within a window to earn a benefit. Issuers frequently want customers to approach the target rather than complete it, since completion means bearing the cost of the benefit. The campaign is therefore designed to stop short of 100%.

```
Entry            the offer's base
Send    Day 1    email
Send    Day 3    SMS
Day 10  progress 80% or less?  → Send email    else Exit
Day 15  progress 80% or less?  → Send SMS      else Exit
Day 20  progress 50% or less?  → Send SMS      else Exit
Day 30  progress 20% or less?  → Send SMS      else Exit
Exit

Goal             none
```

**Two points to note.**

- **The progress band is a cost control**, not only a targeting rule. Stopping at 80% is the mechanism by which the issuer avoids paying out the benefit.
- **The Conditions serve as the exit.** Progress only increases, so a customer who falls outside a band can never satisfy a narrower one later. No goal is required, and none is set.

### 3. EMI and dormancy

Two campaigns sharing one structure: target the right moment, then stop as soon as the customer acts.

**Outstanding to EMI** — conversion peaks shortly after the statement is generated, when the customer sees the balance and is deciding how to pay it.

```
Entry · Audience  OS-to-EMI journey batch,
                  narrowed to: statement generated in the last 3 days
Send → Wait → Send → Wait → Exit

Goal              EMI status changed to Successful · stop messaging on conversion
```

**Dormant reactivation** — escalating offers, stopping as soon as the customer transacts.

```
Entry · Audience  no transaction in the last 90 days
Day 1    email    card features they already have
Day 3    SMS      same
Day 6    email    voucher offer
Day 10   SMS      reminder
Day 15   SMS      cashback offer
Day 20   SMS      reminder
Exit

Goal              made a transaction · stop messaging on conversion
```

**Zero Conditions, twelve steps.** Conversion is evaluated continuously rather than at a step, so no check is required before each send.

Note: because Phase 1 only sends messages, the voucher and cashback must be issued to the whole audience in advance. What the campaign optimises is which customers *hear* about them, not which customers hold them.

## Rules and constraints

Eight rules, each resolving a question that would otherwise have to be decided per campaign.

1. **Filters only subtract.** A Condition mid-journey can narrow who continues. It can never admit a customer the entry did not cover.
2. **One offer per campaign.** Four milestones on four different cycles are four campaigns, not four paths from a single entry.
3. **No goal means no control group.** Withholding the campaign from a share of the audience with nothing to compare against is cost without return. The builder should prevent it.
4. **Comparisons come from the type, never from the attribute.** This is what keeps the attribute list inexpensive to extend.
5. **Where a filter is allowed is data, not code.** Previous message outcome is available on a Condition and a Branch, never at entry, since no message has been sent at that point.
6. **A conversion is the first qualifying event after the customer entered**, within the window, measured from entry. It decides what the campaign may claim credit for. It never decides whether a message goes out.
7. **The held-back group is measured the same way, over the same window.** Measuring the two groups over different periods would invalidate the comparison.
8. **Quiet hours always apply.** 9pm to 9am, platform-wide. The campaign's only choice is what happens to a message that comes due inside the window: queue it to the next slot, or drop it.

### Two constraints to note

**"As it was at entry" means a tag.** A campaign targeting "customers who were highly engaged last month" cannot express that as a filter. There is no point-in-time concept, and a lookback evaluated on day 25 covers a different month than it did on day 1. The mechanism is a tag applied to the audience before the campaign starts, which is fixed by construction. Where operations maintain a rolling tag, it must be copied to a campaign-specific one, or the campaign returns the wrong audience partway through.

**A message already handed to the provider still goes out.** If a customer converts between a send being picked up for delivery and delivered, they receive one further message. The window is small and this is accepted, but "they receive no further messages" is not strictly accurate and should not be stated as absolute.

## Out of scope

### Features

| Item | Why |
| --- | --- |
| Maker-checker | Slots in between Submit and Scheduled later, without changing the states |
| Pause | Would mean deciding what happens to everyone mid-journey. Complexity for no clear gain |
| Issuing an offer as a step | Drip only sends messages. A step that gives a customer something is a bigger change than anything else here |
| Frequency caps in the builder | The engine already enforces caps and cooldowns. What is missing is where you set them and at what scope — and one campaign's budget silently eating another's is the question to answer first |
| Excluding one campaign's audience from another | A real need. A label on each campaign plus an audience filter that excludes by label is the shape |
| Campaign priority or arbitration | Needs something that weighs every campaign against every other. We have no such thing |
| Several goal events | Kept to one event for the first version |
| Entry-time snapshots | Checked and not possible: the engine has no point-in-time concept, only filters relative to now |

### Attributes

53 of the 68 currently in the prototype.

| Attribute group | Count | Why |
| --- | --- | --- |
| Card controls — all of them | 16 | Twelve are per-channel rupee limits that exist in no system. The four channel switches are also wrong: the real set is twelve booleans across domestic and international |
| Customer — all of them | 6 | Not one campaign we want to run uses a customer attribute |
| Card — most of them | 18 | Redundant booleans: physically issued, virtually issued, locked, blocked, hotlisted, PIN set, first purchase done. "Is ever activated" answers what activation campaigns actually ask |
| Account — some | 8 | Current limit, assigned limit, interest, eSign, eNACH, block codes, and row timestamps. Utilisation survives; its two inputs do not need to be separately filterable |
| App activity | 1 | Nothing named asks for it yet |
| Transaction attributes as a filter | 4 | Type, status, MCC and initiated-by. EMI Eligible and Amount survive as event conditions |

### Deferred, not rejected

- **Statement generated this cycle** — an AU requirement, for "points expiring, for customers with no statement". This is a state the system does not model rather than a column that can be added, so it warrants its own round of work.
- **Last redemption date** — Required for "large points balance, no redemption in N months". The balance exists; the date does not.

## Dependencies

### The warehouse

Drip resolves audiences by querying the warehouse rather than calling services, so the attribute list above *is* the column list. Six columns are new:

| Column | For |
| --- | --- |
| DPD | Excluding delinquent accounts from promotions |
| Available points | Reward threshold campaigns |
| Points expiring by | Reward expiry campaigns, which currently cannot be targeted at all |
| Transaction count, over a window | "Has not spent in N months" — dormancy |
| Transaction value, over a window | High and low value segments |

The two statement dates come from `cms_db.credit_account` — `last_statement_generated_on` is the bill date, `last_statement_due_on` is the due date. These are the columns campaigns run on today. Note that the core banking code marks both as deprecated in favour of the statement record. If they stop being written, every bill-timed campaign returns an empty audience rather than failing visibly, so this is worth confirming with the core banking team.

Three questions for the warehouse implementation:

1. **Can the lookback window be any number of days**, or are there precomputed buckets? Running the query at request time allows any N. Precomputed columns would restrict it to 7, 30 or 90, and the builder would have to stop offering a free-form number.
2. **How far behind is the data?** Entry can be an event, which arrives live, while the filter behind it reads the warehouse. For dormancy this is self-correcting, since a wrongly enrolled customer exits on their next transaction, but the lag needs to be known.
3. **Who runs the query mid-journey?** A Condition reads the warehouse when a customer reaches it, and the engine re-checks eligibility before each send. If drip resolves an audience once and passes a list to the engine, the engine cannot re-run that query.

### The prototype

The prototype currently shows all 68 attributes. It should indicate which 15 are in Phase 1 without removing the rest.

| Change | Size |
| --- | --- |
| A single list naming the 15, and a helper that resolves whether an attribute is in Phase 1 | one constant, one function |
| A label in the attribute picker on every attribute outside that list | one render change |
| The submit gate names it, so a campaign built on a later-phase attribute says so plainly | one rule |
| A test asserting the 15, so the scope cannot change unnoticed | one test |

**No structural change.** Nothing is deleted or moved, the scope is readable in one place, and changing it later is a single edit rather than migrating data between two lists. This follows the approach the prototype already takes for event categories that are not yet built: label them in the picker, keep them selectable.

## Open questions

|  | Needs | From |
| --- | --- | --- |
| Lookback window: any number of days, or fixed buckets | an answer | whoever builds the warehouse |
| How stale the warehouse data can be | an answer | same |
| Who runs a filter's query mid-journey, and before a send | a decision | drip + engine |
| Milestone campaigns are unmeasured | accepted for now | — |
| `Bill paid` as an attribute | a decision | product |
| Variant percentages | a fix | — |

### Notes on the last three

**Milestone campaigns have no goal**, so they get no conversion count and no control comparison. This is accepted: the Conditions perform the filtering and nothing needs to be built. Note that the outcome the issuer is buying is incremental spend, and comparing spend between the messaged and held-back groups is a different report than the one currently built. That is a later round of work in either case.

**`Bill paid` is a low-cost addition.** The warehouse already joins the statement to obtain the two dates, and payment status comes with it. "Bill due in 5 days **and** not yet paid" is a considerably better EMI audience than the date alone. There is no value in messaging a customer who has already paid, which is what would happen today.

**Variant percentages are only checked as a total**, so a 100/0 split passes validation with a variant no customer ever reaches. Small, and worth fixing independently of everything above.
