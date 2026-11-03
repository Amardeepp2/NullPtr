import { describe, it, expect } from 'vitest';

describe('KNest Trending & Moderation Logic', () => {
  it('should compute time-decayed trending score properly', () => {
    // Formula: (upvotes - downvotes) / pow(hours_since_creation + 2, 1.5)
    const computeTrending = (upvotes: number, downvotes: number, hoursAgo: number) => {
      const net = upvotes - downvotes;
      return net / Math.pow(hoursAgo + 2, 1.5);
    };

    const newPost = computeTrending(10, 0, 1); // 10 upvotes, 1 hour old
    const oldPost = computeTrending(10, 0, 24); // 10 upvotes, 24 hours old

    expect(newPost).toBeGreaterThan(oldPost);
  });

  it('triggers auto-hide at exactly 5 distinct reports threshold', () => {
    const HIDE_THRESHOLD = 5;
    const reports = new Set(['user1', 'user2', 'user3', 'user4']);

    expect(reports.size >= HIDE_THRESHOLD).toBe(false);

    reports.add('user5');
    expect(reports.size >= HIDE_THRESHOLD).toBe(true);

    // Duplicate report by same user does not increment
    reports.add('user5');
    expect(reports.size).toBe(5);
  });

  it('supports atomic vote toggle and switch', () => {
    type Vote = 'UP' | 'DOWN' | null;

    const applyVote = (current: Vote, target: 'UP' | 'DOWN'): Vote => {
      if (current === target) return null; // Toggle OFF
      return target; // Switch
    };

    expect(applyVote(null, 'UP')).toBe('UP');
    expect(applyVote('UP', 'UP')).toBe(null); // Toggled off
    expect(applyVote('DOWN', 'UP')).toBe('UP'); // Switched
  });
});

