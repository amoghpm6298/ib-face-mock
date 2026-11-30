// H7 (the part asked for) — quiet hours.
//
// TRAI allows promotional messages between 9am and 9pm, so for an Indian
// issuer this is a rule rather than a preference. The window is platform-wide
// and a campaign cannot move it or switch it off: quibbler resolves it per
// (issuer, channel) from a policy that only an internal API writes, so every
// campaign gets the same default. The one campaign-level choice is what
// happens to a message that comes due inside it, which is exactly the single
// control event-based nudges already ships.
import { describe, expect, it } from 'vitest';
import { dcQuietHoursSentence, dcQuietWindowSentence, DC_DEFAULT_QUIET_HOURS, DC_QUIET_WINDOW } from '../../src/data/quietHours';
import { dcValidateSetup } from '../../src/reducer/campaignReducer';

const SETUP = { name: 'C', issuer: 'IndusInd Bank (IBL)', applyToAllPrograms: true, programs: [], controlPct: 10 };
const msgs = (quietHours: unknown) => dcValidateSetup({ ...SETUP, quietHours } as never).map((i) => i.message).join(' | ');

describe('the window is the platform, not the campaign', () => {
  it('matches quibbler\'s own quiet-hours defaults', () => {
    expect(DC_QUIET_WINDOW).toEqual({ start: '21:00', end: '09:00', timezone: 'Asia/Kolkata' });
  });

  it('reads as a plain statement of what every campaign gets', () => {
    expect(dcQuietWindowSentence()).toBe('No messages between 9:00 PM and 9:00 AM.');
  });
});

describe('saying what happens to a message caught inside it', () => {
  it('queues by default, and says when it will go out', () => {
    expect(dcQuietHoursSentence(DC_DEFAULT_QUIET_HOURS)).toBe(
      'No messages between 9:00 PM and 9:00 AM. A message due in that window is queued and goes out when quiet hours end.',
    );
  });

  it('says the other behaviour just as plainly', () => {
    expect(dcQuietHoursSentence({ handling: 'drop' })).toContain('is not sent at all');
  });

  it('defaults to queueing rather than dropping', () => {
    expect(DC_DEFAULT_QUIET_HOURS).toEqual({ handling: 'defer' });
  });
});

describe('there is no way to be outside quiet hours', () => {
  // The old model had an on/off toggle and editable times. Neither could be
  // honoured — the engine takes no campaign when it resolves the policy — so
  // a campaign with nothing set is protected, never exempt.
  it('a campaign saved before this existed still reads as protected', () => {
    expect(dcQuietHoursSentence(undefined)).toBe(dcQuietHoursSentence(DC_DEFAULT_QUIET_HOURS));
  });

  it('never says quiet hours are off, for any input', () => {
    for (const q of [undefined, { handling: 'defer' } as const, { handling: 'drop' } as const]) {
      expect(dcQuietHoursSentence(q)).not.toMatch(/off|any time of day/);
    }
  });
});

describe('the submit gate', () => {
  // Nothing left to refuse: there are no times to leave blank and no window
  // to invert. The checks that used to live here went with the controls.
  it('refuses nothing about quiet hours', () => {
    expect(msgs({ handling: 'defer' })).toBe('');
    expect(msgs({ handling: 'drop' })).toBe('');
    expect(msgs(undefined)).toBe('');
  });
});
