import { formatCardEstimate, parseCardEstimate } from './card-estimate';

describe('Card estimate input', () => {
  it('accepts minutes and combined durations and restores the saved duration', () => {
    for (const [value, minutes] of [
      ['45 min', 45],
      ['90', 90],
      ['1h 30min', 90],
      ['1 h 30 min', 90],
      ['2h', 120],
      ['1:30', 90],
      ['', null],
      ['0', null],
    ] as const) {
      expect(parseCardEstimate(value)).withContext(value).toBe(minutes);
      expect(parseCardEstimate(formatCardEstimate(minutes))).toBe(minutes);
    }
  });
  it('rejects malformed, negative, fractional and unsafe durations', () => {
    for (const value of ['abc', '-30', '1.5h', '1:90', '30min extra', '999999999999999999999h']) {
      expect(parseCardEstimate(value)).withContext(value).toBeUndefined();
    }
  });
});
