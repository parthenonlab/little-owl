import { PokemonExplorePayload } from '@/interfaces/pokemon';

import {
  clearEncounters,
  deleteEncounter,
  endThrow,
  getEncounter,
  hasEncounter,
  isThrowing,
  setEncounter,
  startThrow,
} from '@/state/encounters';

const encounter = { id: 25, name: 'Pikachu' } as PokemonExplorePayload;

describe('encounters state', () => {
  beforeEach(() => clearEncounters());

  it('stores and returns an encounter by Discord ID', () => {
    setEncounter('42', encounter);

    expect(hasEncounter('42')).toBe(true);
    expect(getEncounter('42')).toBe(encounter);
    expect(hasEncounter('43')).toBe(false);
  });

  it('deletes an encounter', () => {
    setEncounter('42', encounter);

    deleteEncounter('42');

    expect(hasEncounter('42')).toBe(false);
    expect(getEncounter('42')).toBeUndefined();
  });

  it('clears all encounters and returns how many there were', () => {
    setEncounter('42', encounter);
    setEncounter('43', encounter);

    expect(clearEncounters()).toBe(2);

    expect(hasEncounter('42')).toBe(false);
    expect(hasEncounter('43')).toBe(false);
  });

  it('allows one throw at a time per user', () => {
    expect(startThrow('42')).toBe(true);
    expect(startThrow('42')).toBe(false);
    expect(startThrow('43')).toBe(true);
    expect(isThrowing('42')).toBe(true);

    endThrow('42');

    expect(isThrowing('42')).toBe(false);
    expect(startThrow('42')).toBe(true);
  });

  it('clears throws in progress', () => {
    startThrow('42');

    clearEncounters();

    expect(isThrowing('42')).toBe(false);
  });
});
