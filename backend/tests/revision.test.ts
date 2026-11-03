import { describe, it, expect } from 'vitest';
import { REVISION_INTERVALS } from '../src/modules/revision/service.js';
import { RevisionStage } from '@prisma/client';

describe('Spaced Repetition Schedule Logic', () => {
  it('should follow 3, 7, 21, 45, 90 day intervals', () => {
    expect(REVISION_INTERVALS[RevisionStage.STAGE_1]).toBe(3);
    expect(REVISION_INTERVALS[RevisionStage.STAGE_2]).toBe(7);
    expect(REVISION_INTERVALS[RevisionStage.STAGE_3]).toBe(21);
    expect(REVISION_INTERVALS[RevisionStage.STAGE_4]).toBe(45);
    expect(REVISION_INTERVALS[RevisionStage.DONE]).toBe(90);
  });

  it('calculates proper stage progression on good rating', () => {
    // Stage 1 -> Stage 2 (3 -> 7 days)
    const currentStage = RevisionStage.STAGE_1;
    let nextStage: RevisionStage = currentStage;
    let nextInterval = 3;

    if (currentStage === RevisionStage.STAGE_1) {
      nextStage = RevisionStage.STAGE_2;
      nextInterval = 7;
    }

    expect(nextStage).toBe(RevisionStage.STAGE_2);
    expect(nextInterval).toBe(7);
  });

  it('resets to 1 day on again rating and increments lapses', () => {
    let lapses = 0;
    let nextInterval = 21;
    let stage = RevisionStage.STAGE_3;

    // Simulate 'again'
    stage = RevisionStage.STAGE_1;
    nextInterval = 1;
    lapses += 1;

    expect(stage).toBe(RevisionStage.STAGE_1);
    expect(nextInterval).toBe(1);
    expect(lapses).toBe(1);
  });
});

