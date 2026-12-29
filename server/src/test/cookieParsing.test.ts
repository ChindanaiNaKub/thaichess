import { describe, expect, it } from 'vitest';
import { parseCookies } from '../auth';

describe('parseCookies', () => {
  it('parses and decodes standard cookie pairs', () => {
    expect(parseCookies('a=1; thaichess_session=abc%2Bdef')).toEqual({
      a: '1',
      thaichess_session: 'abc+def',
    });
  });

  it('keeps malformed percent-encoding instead of throwing', () => {
    expect(parseCookies('bad=%E0%A4%A; good=ok')).toEqual({
      bad: '%E0%A4%A',
      good: 'ok',
    });
  });

  it('ignores empty keys and malformed pairs', () => {
    expect(parseCookies(undefined)).toEqual({});
    expect(parseCookies('=value; ; flag')).toEqual({});
  });
});
