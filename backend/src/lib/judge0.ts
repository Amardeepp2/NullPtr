import { env } from '../config/env.js';
import { logger } from './logger.js';
import { SubmissionStatus } from '@prisma/client';

export interface LanguageConfig {
  id: number;
  name: string;
  extension: string;
  monacoLanguage: string;
}

// Judge0 Language IDs map
export const SUPPORTED_LANGUAGES: Record<string, LanguageConfig> = {
  cpp: {
    id: 54, // C++ (GCC 9.2.0)
    name: 'C++17',
    extension: 'cpp',
    monacoLanguage: 'cpp',
  },
  c: {
    id: 50, // C (GCC 9.2.0)
    name: 'C (GCC)',
    extension: 'c',
    monacoLanguage: 'c',
  },
  java: {
    id: 62, // Java (OpenJDK 13.0.1)
    name: 'Java',
    extension: 'java',
    monacoLanguage: 'java',
  },
  python: {
    id: 71, // Python (3.8.1)
    name: 'Python 3',
    extension: 'py',
    monacoLanguage: 'python',
  },
  javascript: {
    id: 63, // JavaScript (Node.js 12.14.0)
    name: 'JavaScript (Node.js)',
    extension: 'js',
    monacoLanguage: 'javascript',
  },
};

export interface Judge0SubmissionRequest {
  source_code: string;
  language_id: number;
  stdin?: string;
  expected_output?: string;
  cpu_time_limit?: number; // in seconds
  memory_limit?: number; // in KB
}

export interface Judge0SubmissionResult {
  token: string;
  status: {
    id: number;
    description: string;
  };
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null;
  memory: number | null;
}

export interface TestCaseEvaluation {
  testCaseId: string;
  order: number;
  isSample: boolean;
  status: SubmissionStatus;
  runtimeMs: number;
  memoryKb: number;
  stdout?: string;
  expectedOutput?: string;
  input?: string;
  errorMessage?: string;
}

export interface BatchEvaluationSummary {
  verdict: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  maxRuntimeMs: number;
  maxMemoryKb: number;
  stderr?: string;
  testCases: TestCaseEvaluation[];
}

/**
 * Normalizes output strings for comparison:
 * - Replaces CRLF with LF
 * - Trims trailing whitespace on each line
 * - Trims overall leading and trailing whitespace
 * - Supports optional floating point tolerance
 */
export function normalizeOutput(output: string | null | undefined, floatTolerance?: number): string {
  if (!output) return '';

  const lines = output
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd());

  // Remove trailing empty lines
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }

  const cleaned = lines.join('\n').trim();

  if (floatTolerance !== undefined && floatTolerance > 0) {
    // If output is pure float or contains floats, compare with tolerance
    const num = parseFloat(cleaned);
    if (!isNaN(num)) {
      return num.toFixed(Math.max(2, Math.abs(Math.log10(floatTolerance))));
    }
  }

  return cleaned;
}

/**
 * Determines final verdict based on priority:
 * COMPILE_ERROR > RUNTIME_ERROR > TLE > MLE > WRONG_ANSWER > ACCEPTED
 */
export function deriveFinalVerdict(statuses: SubmissionStatus[]): SubmissionStatus {
  if (statuses.length === 0) return SubmissionStatus.INTERNAL_ERROR;

  const priorityOrder: SubmissionStatus[] = [
    SubmissionStatus.COMPILE_ERROR,
    SubmissionStatus.INTERNAL_ERROR,
    SubmissionStatus.RUNTIME_ERROR,
    SubmissionStatus.TLE,
    SubmissionStatus.MLE,
    SubmissionStatus.WRONG_ANSWER,
    SubmissionStatus.ACCEPTED,
  ];

  for (const p of priorityOrder) {
    if (statuses.includes(p)) {
      return p;
    }
  }

  return SubmissionStatus.ACCEPTED;
}

/**
 * Maps Judge0 Status ID to SubmissionStatus enum
 */
export function mapJudge0Status(statusId: number): SubmissionStatus {
  switch (statusId) {
    case 3: // Accepted
      return SubmissionStatus.ACCEPTED;
    case 4: // Wrong Answer
      return SubmissionStatus.WRONG_ANSWER;
    case 5: // Time Limit Exceeded
      return SubmissionStatus.TLE;
    case 6: // Compilation Error
      return SubmissionStatus.COMPILE_ERROR;
    case 7: // Runtime Error (SIGSEGV)
    case 8: // Runtime Error (SIGXFSZ)
    case 9: // Runtime Error (SIGFPE)
    case 10: // Runtime Error (SIGABRT)
    case 11: // Runtime Error (NZEC)
    case 12: // Runtime Error (Other)
      return SubmissionStatus.RUNTIME_ERROR;
    case 13: // Internal Error
    case 14: // Exec Format Error
      return SubmissionStatus.INTERNAL_ERROR;
    default:
      if (statusId === 1) return SubmissionStatus.QUEUED;
      if (statusId === 2) return SubmissionStatus.RUNNING;
      return SubmissionStatus.RUNTIME_ERROR;
  }
}

export class Judge0Client {
  private baseUrl: string;
  private apiKey?: string;
  private isRapidApi: boolean;

  constructor() {
    this.baseUrl = env.JUDGE0_URL.replace(/\/$/, '');
    this.apiKey = env.JUDGE0_API_KEY;
    this.isRapidApi = env.JUDGE0_MODE === 'rapidapi' || this.baseUrl.includes('rapidapi.com');
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (this.apiKey) {
      if (this.isRapidApi) {
        headers['X-RapidAPI-Key'] = this.apiKey;
        headers['X-RapidAPI-Host'] = new URL(this.baseUrl).host;
      } else {
        headers['X-Auth-Token'] = this.apiKey;
      }
    }

    return headers;
  }

  /**
   * Submit a batch of test cases to Judge0
   */
  async submitBatch(submissions: Judge0SubmissionRequest[]): Promise<string[]> {
    const url = `${this.baseUrl}/submissions/batch?base64_encoded=true`;

    const encodedSubmissions = submissions.map((sub) => ({
      source_code: Buffer.from(sub.source_code).toString('base64'),
      language_id: sub.language_id,
      stdin: sub.stdin ? Buffer.from(sub.stdin).toString('base64') : undefined,
      cpu_time_limit: sub.cpu_time_limit,
      memory_limit: sub.memory_limit,
    }));

    const response = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ submissions: encodedSubmissions }),
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error({ status: response.status, body: errText }, 'Judge0 batch submit failed');
      throw new Error(`Judge0 API error (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as Array<{ token: string }>;
    return data.map((d) => d.token);
  }

  /**
   * Poll batch submission results with exponential backoff
   */
  async pollBatch(tokens: string[], maxWaitMs = 25000): Promise<Judge0SubmissionResult[]> {
    const tokensParam = tokens.join(',');
    const url = `${this.baseUrl}/submissions/batch?tokens=${tokensParam}&base64_encoded=true&fields=token,status,stdout,stderr,compile_output,message,time,memory`;

    const startTime = Date.now();
    let delay = 500;

    while (Date.now() - startTime < maxWaitMs) {
      await new Promise((r) => setTimeout(r, delay));

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Judge0 poll failed: ${response.statusText}`);
      }

      const body = (await response.json()) as { submissions: Judge0SubmissionResult[] };
      const submissions = body.submissions;

      const allFinished = submissions.every(
        (sub) => sub.status.id !== 1 && sub.status.id !== 2 // 1=In Queue, 2=Processing
      );

      if (allFinished) {
        // Decode base64 outputs
        return submissions.map((sub) => ({
          ...sub,
          stdout: sub.stdout ? Buffer.from(sub.stdout, 'base64').toString('utf-8') : null,
          stderr: sub.stderr ? Buffer.from(sub.stderr, 'base64').toString('utf-8') : null,
          compile_output: sub.compile_output
            ? Buffer.from(sub.compile_output, 'base64').toString('utf-8')
            : null,
        }));
      }

      delay = Math.min(delay * 1.5, 2000);
    }

    throw new Error('Judge0 batch evaluation timed out');
  }
}

export const judge0Client = new Judge0Client();

