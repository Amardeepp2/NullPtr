import { describe, it, expect } from 'vitest';
import {
  normalizeOutput,
  deriveFinalVerdict,
  SUPPORTED_LANGUAGES,
} from '../src/lib/judge0.js';
import { SubmissionStatus } from '@prisma/client';

describe('Judge0 Output Normalizer', () => {
  it('should trim trailing whitespace on lines and trailing empty lines', () => {
    const raw = 'Hello World   \r\nSecond line\t  \r\n\r\n';
    const normalized = normalizeOutput(raw);
    expect(normalized).toBe('Hello World\nSecond line');
  });

  it('should convert Windows CRLF to standard LF', () => {
    const raw = 'line1\r\nline2\r\nline3';
    expect(normalizeOutput(raw)).toBe('line1\nline2\nline3');
  });

  it('should handle empty or null output gracefully', () => {
    expect(normalizeOutput('')).toBe('');
    expect(normalizeOutput(null)).toBe('');
    expect(normalizeOutput(undefined)).toBe('');
  });

  it('should respect float tolerance when provided', () => {
    const raw = '3.14159265';
    expect(normalizeOutput(raw, 0.01)).toBe('3.14');
  });
});

describe('Judge0 Verdict Priority Resolution', () => {
  it('should prioritize COMPILE_ERROR over all other verdicts', () => {
    const statuses = [
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.WRONG_ANSWER,
      SubmissionStatus.COMPILE_ERROR,
      SubmissionStatus.TLE,
    ];
    expect(deriveFinalVerdict(statuses)).toBe(SubmissionStatus.COMPILE_ERROR);
  });

  it('should prioritize RUNTIME_ERROR over TLE and WRONG_ANSWER', () => {
    const statuses = [
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.WRONG_ANSWER,
      SubmissionStatus.TLE,
      SubmissionStatus.RUNTIME_ERROR,
    ];
    expect(deriveFinalVerdict(statuses)).toBe(SubmissionStatus.RUNTIME_ERROR);
  });

  it('should prioritize TLE over WRONG_ANSWER', () => {
    const statuses = [
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.WRONG_ANSWER,
      SubmissionStatus.TLE,
    ];
    expect(deriveFinalVerdict(statuses)).toBe(SubmissionStatus.TLE);
  });

  it('should prioritize WRONG_ANSWER over ACCEPTED', () => {
    const statuses = [
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.WRONG_ANSWER,
    ];
    expect(deriveFinalVerdict(statuses)).toBe(SubmissionStatus.WRONG_ANSWER);
  });

  it('should return ACCEPTED only when all test cases are ACCEPTED', () => {
    const statuses = [
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.ACCEPTED,
      SubmissionStatus.ACCEPTED,
    ];
    expect(deriveFinalVerdict(statuses)).toBe(SubmissionStatus.ACCEPTED);
  });
});

describe('Judge0 Supported Languages', () => {
  it('should support C++, Java, Python, JavaScript, and C', () => {
    expect(SUPPORTED_LANGUAGES.cpp).toBeDefined();
    expect(SUPPORTED_LANGUAGES.java).toBeDefined();
    expect(SUPPORTED_LANGUAGES.python).toBeDefined();
    expect(SUPPORTED_LANGUAGES.javascript).toBeDefined();
    expect(SUPPORTED_LANGUAGES.c).toBeDefined();
  });
});

