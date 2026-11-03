import { PrismaClient, Role, TrackKind, Difficulty } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Admin Bootstrap
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@nullpointer.dev';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminStrongP@ss123';
  const adminUsername = process.env.ADMIN_USERNAME || 'nulladmin';

  const existingAdmin = await prisma.user.findFirst({
    where: { OR: [{ email: adminEmail }, { username: adminUsername }] },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        username: adminUsername,
        passwordHash,
        role: Role.ADMIN,
        isVerified: true,
        institute: 'Null Pointer Core Team',
        avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=${adminUsername}`,
      },
    });
    console.log(`✅ Created default Admin: ${admin.email}`);
  } else {
    console.log(`ℹ️ Admin already exists: ${existingAdmin.email}`);
  }

  // 2. Demo User Bootstrap
  const demoEmail = 'student@nullpointer.dev';
  const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!existingDemo) {
    const passwordHash = await bcrypt.hash('StudentP@ss123', 10);
    await prisma.user.create({
      data: {
        email: demoEmail,
        username: 'coder_zero',
        passwordHash,
        role: Role.USER,
        isVerified: true,
        institute: 'NIT Trichy',
        avatarUrl: `https://api.dicebear.com/7.x/identicon/svg?seed=coder_zero`,
      },
    });
    console.log(`✅ Created demo student user: ${demoEmail}`);
  }

  // 3. Tracks Bootstrap (DSA & CS)
  const dsaTrack = await prisma.track.upsert({
    where: { slug: 'dsa' },
    update: {},
    create: {
      slug: 'dsa',
      title: 'Data Structures & Algorithms',
      kind: TrackKind.DSA,
      order: 1,
    },
  });

  const csTrack = await prisma.track.upsert({
    where: { slug: 'cs-core' },
    update: {},
    create: {
      slug: 'cs-core',
      title: 'Computer Science Fundamentals',
      kind: TrackKind.CS,
      order: 2,
    },
  });

  // 4. CS Subjects & Topics
  const subjectsData = [
    {
      slug: 'os',
      title: 'Operating Systems',
      trackId: csTrack.id,
      order: 1,
      topics: [
        {
          slug: 'process-threads',
          title: 'Processes, Threads & Concurrency',
          order: 1,
          contentMd: `# Processes & Threads

## Process Concept
A **process** is an active program in execution including program counter, stack, data section, and registers.

### Process States
- **New**: The process is being created.
- **Ready**: Waiting to be assigned to a processor.
- **Running**: Instructions are being executed.
- **Waiting/Blocked**: Waiting for some event (I/O completion).
- **Terminated**: Finished execution.

## Threads
A **thread** is a basic unit of CPU utilization (lightweight process). Threads in the same process share:
- Code section
- Data section
- OS resources (open files)

Each thread has its own **Program Counter, Register set, and Stack**.
`,
        },
        {
          slug: 'cpu-scheduling',
          title: 'CPU Scheduling Algorithms',
          order: 2,
          contentMd: `# CPU Scheduling

## Core Concepts
CPU scheduling decides which process in the ready queue is allocated the CPU core.

### Criteria
1. **CPU Utilization**: Percentage of time CPU is busy.
2. **Throughput**: Number of processes completed per unit time.
3. **Turnaround Time**: Time from submission to completion.
4. **Waiting Time**: Total time spent in ready queue.
5. **Response Time**: Time from submission to first response.

### Common Algorithms
- **FCFS** (First-Come, First-Served)
- **SJF** (Shortest Job First - optimal average waiting time)
- **Round Robin (RR)** with time quantum
- **Priority Scheduling** (preemptive and non-preemptive)
`,
        },
      ],
    },
    {
      slug: 'dbms',
      title: 'Database Management Systems',
      trackId: csTrack.id,
      order: 2,
      topics: [
        {
          slug: 'acid-properties',
          title: 'ACID Properties & Transactions',
          order: 1,
          contentMd: `# Transactions & ACID Properties

A database transaction symbolizes a unit of work performed within a database management system.

## The ACID Principles
- **Atomicity**: "All or nothing" execution.
- **Consistency**: Database transitions from one valid state to another valid state according to all schema rules.
- **Isolation**: Concurrent execution of transactions yields the same state that would be obtained if executed serially.
- **Durability**: Once committed, the transaction's changes survive system crashes or power failures.
`,
        },
      ],
    },
  ];

  for (const sub of subjectsData) {
    const subject = await prisma.subject.upsert({
      where: { slug: sub.slug },
      update: { title: sub.title, order: sub.order },
      create: {
        slug: sub.slug,
        title: sub.title,
        trackId: sub.trackId,
        order: sub.order,
      },
    });

    for (const top of sub.topics) {
      await prisma.topic.upsert({
        where: { slug: top.slug },
        update: { title: top.title, order: top.order, contentMd: top.contentMd },
        create: {
          slug: top.slug,
          title: top.title,
          order: top.order,
          contentMd: top.contentMd,
          subjectId: subject.id,
        },
      });
    }
  }

  // 5. DSA Subject & Sample Problems
  const dsaSubject = await prisma.subject.upsert({
    where: { slug: 'dsa-core' },
    update: {},
    create: {
      slug: 'dsa-core',
      title: 'Core Algorithms',
      trackId: dsaTrack.id,
      order: 1,
    },
  });

  const arrayTopic = await prisma.topic.upsert({
    where: { slug: 'arrays-and-hashing' },
    update: {},
    create: {
      slug: 'arrays-and-hashing',
      title: 'Arrays & Hashing',
      order: 1,
      contentMd: '# Arrays & Hashing\n\nFundamental data structures for constant-time lookups and indexed storage.',
      subjectId: dsaSubject.id,
    },
  });

  // Seed Problems
  const p1 = await prisma.problem.upsert({
    where: { slug: 'two-sum' },
    update: {},
    create: {
      slug: 'two-sum',
      title: 'Two Sum',
      statementMd: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Output the two 0-based indices separated by a space, sorted in ascending order.`,
      difficulty: Difficulty.EASY,
      constraintsMd: `- 2 <= nums.length <= 10^4\n- -10^9 <= nums[i] <= 10^9\n- -10^9 <= target <= 10^9\n- Only one valid answer exists.`,
      timeLimitMs: 1000,
      memoryLimitKb: 131072,
      topics: {
        connect: [{ id: arrayTopic.id }],
      },
      testCases: {
        create: [
          {
            input: '4\n2 7 11 15\n9',
            expectedOutput: '0 1',
            isSample: true,
            order: 1,
          },
          {
            input: '3\n3 2 4\n6',
            expectedOutput: '1 2',
            isSample: true,
            order: 2,
          },
          {
            input: '2\n3 3\n6',
            expectedOutput: '0 1',
            isSample: false,
            order: 3,
          },
        ],
      },
    },
  });

  const p2 = await prisma.problem.upsert({
    where: { slug: 'valid-parentheses' },
    update: {},
    create: {
      slug: 'valid-parentheses',
      title: 'Valid Parentheses',
      statementMd: `Given a string \`s\` containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

Output "true" or "false".`,
      difficulty: Difficulty.EASY,
      constraintsMd: `- 1 <= s.length <= 10^4\n- s consists of parentheses only '()[]{}'.`,
      timeLimitMs: 1000,
      memoryLimitKb: 131072,
      topics: {
        connect: [{ id: arrayTopic.id }],
      },
      testCases: {
        create: [
          {
            input: '()',
            expectedOutput: 'true',
            isSample: true,
            order: 1,
          },
          {
            input: '()[]{}',
            expectedOutput: 'true',
            isSample: true,
            order: 2,
          },
          {
            input: '(]',
            expectedOutput: 'false',
            isSample: true,
            order: 3,
          },
          {
            input: '([)]',
            expectedOutput: 'false',
            isSample: false,
            order: 4,
          },
        ],
      },
    },
  });

  // 6. KNest Tags Seed
  const defaultTags = ['OperatingSystems', 'DBMS', 'ComputerNetworks', 'OOP', 'SystemDesign', 'PlacementNotes', 'CheatSheet', 'DSA'];
  for (const tagName of defaultTags) {
    await prisma.tag.upsert({
      where: { name: tagName },
      update: {},
      create: { name: tagName },
    });
  }

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

