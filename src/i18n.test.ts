import { describe, expect, it } from 'vitest';
import { dictionaries } from './i18n';

describe('i18n', () => {
  it('keeps Vietnamese and English dictionaries aligned', () => {
    expect(Object.keys(dictionaries.vi).sort()).toEqual(Object.keys(dictionaries.en).sort());
  });
});
