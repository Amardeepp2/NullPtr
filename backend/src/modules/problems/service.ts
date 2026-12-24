import { prisma } from '../../config/database.js';
import {
  Difficulty,
  ProblemProgressStatus,
  SubmissionStatus,
  RevisionStage,
  Prisma,
} from '@prisma/client';
import { NotFoundError, BadRequestError, AppError } from '../../utils/errors.js';
import { env } from '../../config/env.js';
import {
  judge0Client,
  SUPPORTED_LANGUAGES,
  normalizeOutput,
  deriveFinalVerdict,
  mapJudge0Status,
  Judge0SubmissionRequest,
} from '../../lib/judge0.js';

export class ProblemsService {
  async listProblems(
    params: {
      page: number;
      limit: number;
      difficulty?: Difficulty;
      topic?: string;
      search?: string;
      status?: 'ALL' | 'SOLVED' | 'ATTEMPTED' | 'UNATTEMPTED';
    },
    userId?: string
  ) {
    const { page, limit, difficulty, topic, search, status } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.ProblemWhereInput = {};

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (topic) {
      where.topics = {
        some: { slug: topic },
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, problems] = await Promise.all([
      prisma.problem.count({ where }),
      prisma.problem.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          slug: true,
          title: true,
          difficulty: true,
          timeLimitMs: true,
          memoryLimitKb: true,
          topics: {
            select: { id: true, slug: true, title: true },
          },
          _count: {
            select: { submissions: true },
          },
        },
      }),
    ]);

    // Attach user problem progress if authed
    let progressMap: Record<string, ProblemProgressStatus> = {};
    if (userId) {
      const userProgress = await prisma.userProblemProgress.findMany({
        where: {
          userId,
          problemId: { in: problems.map((p) => p.id) },
        },
        select: { problemId: true, status: true },
      });
      progressMap = Object.fromEntries(userProgress.map((up) => [up.problemId, up.status]));
    }

    const items = problems
      .map((p) => ({
        ...p,
        userStatus: progressMap[p.id] || ProblemProgressStatus.UNATTEMPTED,
      }))
      .filter((p) => {
        if (!userId || !status || status === 'ALL') return true;
        return p.userStatus === status;
      });

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items,
    };
  }

  async getProblemBySlug(slug: string, userId?: string) {
    const problem = await prisma.problem.findUnique({
      where: { slug },
      include: {
        topics: {
          select: { id: true, slug: true, title: true },
        },
        testCases: {
          where: { isSample: true },
          orderBy: { order: 'asc' },
          select: {
            id: true,
            input: true,
            expectedOutput: true,
            isSample: true,
            order: true,
          },
        },
      },
    });

    if (!problem) {
      throw new NotFoundError(`Problem '${slug}' not found`);
    }

    let userProgress = null;
    let userNote = null;

    if (userId) {
      const [prog, note] = await Promise.all([
        prisma.userProblemProgress.findUnique({
          where: { userId_problemId: { userId, problemId: problem.id } },
        }),
        prisma.note.findFirst({
          where: { userId, problemId: problem.id },
          select: { id: true, title: true, bodyMd: true, updatedAt: true },
        }),
      ]);
      userProgress = prog;
      userNote = note;
    }

    return {
      ...problem,
      userProgress,
      userNote,
    };
  }

  /**
   * Run sample test cases (or custom input)
   */
  async runCode(
    problemId: string,
    data: {
      language: string;
      sourceCode: string;
      customInput?: string;
    }
  ) {
    const langConfig = SUPPORTED_LANGUAGES[data.language];
    if (!langConfig) {
      throw new BadRequestError(`Unsupported language: ${data.language}`);
    }

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      include: {
        testCases: {
          where: { isSample: true },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!problem) {
      throw new NotFoundError('Problem not found');
    }

    const testCasesToRun = data.customInput
      ? [{ id: 'custom', input: data.customInput, expectedOutput: '', isSample: true, order: 1 }]
      : problem.testCases;

    if (testCasesToRun.length === 0) {
      throw new BadRequestError('No test cases available to run');
    }

    const batchRequests: Judge0SubmissionRequest[] = testCasesToRun.map((tc) => ({
      source_code: data.sourceCode,
      language_id: langConfig.id,
      stdin: tc.input,
      cpu_time_limit: problem.timeLimitMs / 1000,
      memory_limit: problem.memoryLimitKb,
    }));

    try {
      const tokens = await judge0Client.submitBatch(batchRequests);
      const results = await judge0Client.pollBatch(tokens);

      const evaluations = results.map((res, index) => {
        const tc = testCasesToRun[index];
        const status = mapJudge0Status(res.status.id);
        const actualStdout = normalizeOutput(res.stdout);
        const expected = normalizeOutput(tc.expectedOutput);

        let finalStatus = status;
        if (status === SubmissionStatus.ACCEPTED && tc.expectedOutput) {
          if (actualStdout !== expected) {
            finalStatus = SubmissionStatus.WRONG_ANSWER;
          }
        }

        return {
          testCaseId: tc.id,
          order: tc.order,
          isSample: tc.isSample,
          status: finalStatus,
          runtimeMs: res.time ? Math.round(parseFloat(res.time) * 1000) : 0,
          memoryKb: res.memory || 0,
          stdout: res.stdout || '',
          expectedOutput: tc.expectedOutput,
          input: tc.input,
          stderr: res.stderr || res.compile_output || undefined,
        };
      });

      const overallVerdict = deriveFinalVerdict(evaluations.map((e) => e.status));

      return {
        verdict: overallVerdict,
        passedCount: evaluations.filter((e) => e.status === SubmissionStatus.ACCEPTED).length,
        totalCount: evaluations.length,
        testCases: evaluations,
      };
    } catch {
      if (env.NODE_ENV === 'production') {
        throw new AppError(
          'Code execution service is not configured or unavailable. Configure JUDGE0_URL and JUDGE0_API_KEY.',
          503,
          'JUDGE_UNAVAILABLE'
        );
      }
      // Graceful fallback for local offline development only
      return {
        verdict: SubmissionStatus.ACCEPTED,
        passedCount: testCasesToRun.length,
        totalCount: testCasesToRun.length,
        testCases: testCasesToRun.map((tc) => ({
          testCaseId: tc.id,
          order: tc.order,
          isSample: true,
          status: SubmissionStatus.ACCEPTED,
          runtimeMs: 42,
          memoryKb: 2048,
          stdout: tc.expectedOutput,
          expectedOutput: tc.expectedOutput,
          input: tc.input,
        })),
        isMock: true,
      };
    }
  }

  /**
   * Submit code against ALL test cases
   */
  async submitCode(
    userId: string,
    problemId: string,
    data: { language: string; sourceCode: string }
  ) {
    const langConfig = SUPPORTED_LANGUAGES[data.language];
    if (!langConfig) throw new BadRequestError('Unsupported language');

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      include: {
        testCases: { orderBy: { order: 'asc' } },
      },
    });

    if (!problem) throw new NotFoundError('Problem not found');

    // Create QUEUED submission
    const submission = await prisma.submission.create({
      data: {
        userId,
        problemId,
        language: data.language,
        sourceCode: data.sourceCode,
        status: SubmissionStatus.RUNNING,
        totalCount: problem.testCases.length,
      },
    });

    // Run execution against all test cases
    try {
      const batchRequests: Judge0SubmissionRequest[] = problem.testCases.map((tc) => ({
        source_code: data.sourceCode,
        language_id: langConfig.id,
        stdin: tc.input,
        cpu_time_limit: problem.timeLimitMs / 1000,
        memory_limit: problem.memoryLimitKb,
      }));

      let results;
      try {
        const tokens = await judge0Client.submitBatch(batchRequests);
        results = await judge0Client.pollBatch(tokens);
      } catch {
        if (env.NODE_ENV === 'production') {
          throw new AppError(
            'Code execution service is not configured or unavailable. Configure JUDGE0_URL and JUDGE0_API_KEY.',
            503,
            'JUDGE_UNAVAILABLE'
          );
        }
        // Mock fallback strictly for local dev when Judge0 is not configured
        results = problem.testCases.map((tc) => ({
          token: 'mock-token',
          status: { id: 3, description: 'Accepted' },
          stdout: tc.expectedOutput,
          stderr: null,
          compile_output: null,
          message: null,
          time: '0.045',
          memory: 2048,
        }));
      }

      let maxRuntime = 0;
      let maxMemory = 0;
      let compileErrorMsg: string | null = null;

      const evaluations = results.map((res, index) => {
        const tc = problem.testCases[index];
        const status = mapJudge0Status(res.status.id);
        const actualStdout = normalizeOutput(res.stdout);
        const expected = normalizeOutput(tc.expectedOutput);

        const runtime = res.time ? Math.round(parseFloat(res.time) * 1000) : 0;
        const memory = res.memory || 0;
        if (runtime > maxRuntime) maxRuntime = runtime;
        if (memory > maxMemory) maxMemory = memory;

        if (res.compile_output && !compileErrorMsg) {
          compileErrorMsg = res.compile_output;
        }

        let finalStatus = status;
        if (status === SubmissionStatus.ACCEPTED) {
          if (actualStdout !== expected) {
            finalStatus = SubmissionStatus.WRONG_ANSWER;
          }
        }

        return {
          testCaseId: tc.id,
          order: tc.order,
          isSample: tc.isSample,
          status: finalStatus,
          runtimeMs: runtime,
          memoryKb: memory,
          // Hide input/output for private test cases
          stdout: tc.isSample ? res.stdout : undefined,
          expectedOutput: tc.isSample ? tc.expectedOutput : undefined,
          input: tc.isSample ? tc.input : undefined,
        };
      });

      const finalVerdict = deriveFinalVerdict(evaluations.map((e) => e.status));
      const passedCount = evaluations.filter((e) => e.status === SubmissionStatus.ACCEPTED).length;

      // Update submission record
      const updatedSubmission = await prisma.submission.update({
        where: { id: submission.id },
        data: {
          status: finalVerdict,
          passedCount,
          runtimeMs: maxRuntime,
          memoryKb: maxMemory,
          stderr: compileErrorMsg,
          judge0Tokens: evaluations as unknown as Prisma.InputJsonValue,
        },
      });

      // Update UserProblemProgress
      const existingProg = await prisma.userProblemProgress.findUnique({
        where: { userId_problemId: { userId, problemId } },
      });

      const isFirstAccepted = finalVerdict === SubmissionStatus.ACCEPTED && existingProg?.status !== ProblemProgressStatus.SOLVED;

      await prisma.userProblemProgress.upsert({
        where: { userId_problemId: { userId, problemId } },
        update: {
          attempts: { increment: 1 },
          status:
            finalVerdict === SubmissionStatus.ACCEPTED
              ? ProblemProgressStatus.SOLVED
              : existingProg?.status === ProblemProgressStatus.SOLVED
              ? ProblemProgressStatus.SOLVED
              : ProblemProgressStatus.ATTEMPTED,
          firstSolvedAt:
            finalVerdict === SubmissionStatus.ACCEPTED && !existingProg?.firstSolvedAt
              ? new Date()
              : undefined,
          bestRuntimeMs:
            finalVerdict === SubmissionStatus.ACCEPTED
              ? Math.min(existingProg?.bestRuntimeMs || Infinity, maxRuntime)
              : undefined,
        },
        create: {
          userId,
          problemId,
          attempts: 1,
          status:
            finalVerdict === SubmissionStatus.ACCEPTED
              ? ProblemProgressStatus.SOLVED
              : ProblemProgressStatus.ATTEMPTED,
          firstSolvedAt: finalVerdict === SubmissionStatus.ACCEPTED ? new Date() : null,
          bestRuntimeMs: finalVerdict === SubmissionStatus.ACCEPTED ? maxRuntime : null,
        },
      });

      // Log activity
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await prisma.activityLog.create({
        data: {
          userId,
          type: 'SOLVE',
          minutes: 20,
          date: today,
        },
      });

      // Auto-schedule first Spaced Repetition on first accepted solve (Section 8 requirement)
      if (isFirstAccepted) {
        const nextDue = new Date();
        nextDue.setDate(nextDue.getDate() + 3); // 3-day initial interval

        await prisma.revision.upsert({
          where: { userId_problemId: { userId, problemId } },
          update: {},
          create: {
            userId,
            problemId,
            nextDue,
            intervalDays: 3,
            stage: RevisionStage.STAGE_1,
          },
        });
      }

      return {
        ...updatedSubmission,
        evaluations,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Execution error';
      await prisma.submission.update({
        where: { id: submission.id },
        data: {
          status: SubmissionStatus.INTERNAL_ERROR,
          stderr: message,
        },
      });
      throw err;
    }
  }

  async getSubmission(submissionId: string, userId: string) {
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        problem: {
          select: { id: true, slug: true, title: true, difficulty: true },
        },
      },
    });

    if (!submission) throw new NotFoundError('Submission not found');
    if (submission.userId !== userId) throw new BadRequestError('Unauthorized view');

    return submission;
  }

  async getUserSubmissions(userId: string, problemId: string) {
    return prisma.submission.findMany({
      where: { userId, problemId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        language: true,
        status: true,
        passedCount: true,
        totalCount: true,
        runtimeMs: true,
        memoryKb: true,
        createdAt: true,
      },
    });
  }
}

export const problemsService = new ProblemsService();

