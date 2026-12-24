import fs from 'fs';
import path from 'path';
import { PrismaClient, TrackKind, Difficulty, ImportKind, ImportStatus } from '@prisma/client';

const prisma = new PrismaClient();

interface ValidationReport {
  csTopicsImported: number;
  dsaProblemsImported: number;
  testCasesImported: number;
  skippedFiles: Array<{ file: string; reason: string }>;
  errors: Array<{ item: string; error: string }>;
}

const SUBJECT_TITLE_MAP: Record<string, string> = {
  os: 'Operating Systems',
  dbms: 'Database Management Systems',
  cn: 'Computer Networks',
  oop: 'Object-Oriented Programming',
  systemdesign: 'System Design',
};

async function importCsContent(dataDir: string, report: ValidationReport) {
  const csDir = path.join(dataDir, 'cs');
  if (!fs.existsSync(csDir)) {
    report.skippedFiles.push({ file: csDir, reason: 'Directory not found' });
    return;
  }

  // Ensure CS Track exists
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

  const subjectFolders = fs
    .readdirSync(csDir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));

  let subjectOrder = 1;
  for (const entry of subjectFolders) {
    if (!entry.isDirectory()) continue;

    const subjectSlug = entry.name.toLowerCase();
    const subjectTitle =
      SUBJECT_TITLE_MAP[subjectSlug] ||
      entry.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    const subject = await prisma.subject.upsert({
      where: { slug: subjectSlug },
      update: { title: subjectTitle, order: subjectOrder },
      create: {
        slug: subjectSlug,
        title: subjectTitle,
        trackId: csTrack.id,
        order: subjectOrder,
      },
    });
    subjectOrder++;

    const subjectPath = path.join(csDir, entry.name);
    const files = fs.readdirSync(subjectPath).sort((a, b) => a.localeCompare(b));

    let topicOrder = 1;
    for (const file of files) {
      if (!file.endsWith('.md') && !file.endsWith('.txt')) {
        report.skippedFiles.push({ file: path.join(subjectPath, file), reason: 'Unsupported file type' });
        continue;
      }

      try {
        const filePath = path.join(subjectPath, file);
        const rawContent = fs.readFileSync(filePath, 'utf-8');

        // Extract Title from first header or filename
        const titleMatch = rawContent.match(/^#\s+(.+)$/m);
        const topicSlug = path.parse(file).name.toLowerCase();
        const topicTitle = titleMatch
          ? titleMatch[1].trim()
          : topicSlug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

        await prisma.topic.upsert({
          where: { slug: topicSlug },
          update: {
            title: topicTitle,
            contentMd: rawContent,
            order: topicOrder,
          },
          create: {
            slug: topicSlug,
            title: topicTitle,
            order: topicOrder,
            contentMd: rawContent,
            subjectId: subject.id,
          },
        });
        topicOrder++;

        report.csTopicsImported++;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        report.errors.push({ item: file, error: message });
      }
    }
  }
}

async function importDsaProblems(dataDir: string, report: ValidationReport) {
  const dsaDir = path.join(dataDir, 'dsa');
  if (!fs.existsSync(dsaDir)) {
    report.skippedFiles.push({ file: dsaDir, reason: 'Directory not found' });
    return;
  }

  // Ensure DSA Track and default subject exist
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

  const dsaSubject = await prisma.subject.upsert({
    where: { slug: 'dsa-topics' },
    update: {},
    create: {
      slug: 'dsa-topics',
      title: 'DSA Practice Categories',
      trackId: dsaTrack.id,
      order: 1,
    },
  });

  // Read subdirectories (arrays, strings, trees, etc.)
  const categoryFolders = fs.readdirSync(dsaDir, { withFileTypes: true });

  for (const catEntry of categoryFolders) {
    if (!catEntry.isDirectory()) continue;

    const topicSlug = catEntry.name.toLowerCase();
    const topicTitle = catEntry.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    const topic = await prisma.topic.upsert({
      where: { slug: topicSlug },
      update: { title: topicTitle },
      create: {
        slug: topicSlug,
        title: topicTitle,
        order: 1,
        contentMd: `# ${topicTitle}\n\nCurated DSA problems on ${topicTitle}.`,
        subjectId: dsaSubject.id,
      },
    });

    const catPath = path.join(dsaDir, catEntry.name);
    const guidePath = path.join(catPath, 'README.md');
    if (fs.existsSync(guidePath)) {
      const guideContent = fs.readFileSync(guidePath, 'utf-8');
      const guideTitleMatch = guideContent.match(/^#\s+(.+)$/m);
      await prisma.topic.update({
        where: { id: topic.id },
        data: {
          title: guideTitleMatch ? guideTitleMatch[1].trim() : topicTitle,
          contentMd: guideContent,
        },
      });
    }

    const files = fs.readdirSync(catPath);

    for (const file of files) {
      if (file === 'README.md') continue;
      const filePath = path.join(catPath, file);

      try {
        if (file.endsWith('.json')) {
          const raw = fs.readFileSync(filePath, 'utf-8');
          const data = JSON.parse(raw);

          const slug = data.slug || path.parse(file).name.toLowerCase();
          const title = data.title || slug;
          const difficulty = (data.difficulty?.toUpperCase() as Difficulty) || Difficulty.MEDIUM;

          const problem = await prisma.problem.upsert({
            where: { slug },
            update: {
              title,
              statementMd: data.statementMd || '',
              difficulty,
              constraintsMd: data.constraintsMd || null,
              timeLimitMs: data.timeLimitMs || 1000,
              memoryLimitKb: data.memoryLimitKb || 131072,
              topics: {
                connect: [{ id: topic.id }],
              },
            },
            create: {
              slug,
              title,
              statementMd: data.statementMd || '',
              difficulty,
              constraintsMd: data.constraintsMd || null,
              timeLimitMs: data.timeLimitMs || 1000,
              memoryLimitKb: data.memoryLimitKb || 131072,
              topics: {
                connect: [{ id: topic.id }],
              },
            },
          });

          // Test Cases
          if (Array.isArray(data.testCases)) {
            // Delete old test cases before re-inserting to remain idempotent
            await prisma.testCase.deleteMany({ where: { problemId: problem.id } });

            for (const tc of data.testCases) {
              await prisma.testCase.create({
                data: {
                  problemId: problem.id,
                  input: String(tc.input ?? ''),
                  expectedOutput: String(tc.expectedOutput ?? ''),
                  isSample: Boolean(tc.isSample),
                  order: Number(tc.order || 1),
                },
              });
              report.testCasesImported++;
            }
          }

          report.dsaProblemsImported++;
        } else {
          report.skippedFiles.push({ file: filePath, reason: 'Not a JSON problem descriptor' });
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        report.errors.push({ item: file, error: message });
      }
    }
  }
}

async function main() {
  console.log('📦 Starting Content Importer for data/ folder...');
  const dataDir = path.resolve(process.cwd(), '../data');

  const report: ValidationReport = {
    csTopicsImported: 0,
    dsaProblemsImported: 0,
    testCasesImported: 0,
    skippedFiles: [],
    errors: [],
  };

  const importRun = await prisma.importRun.create({
    data: {
      kind: ImportKind.CS_CONTENT,
      status: ImportStatus.RUNNING,
    },
  });

  try {
    await importCsContent(dataDir, report);
    await importDsaProblems(dataDir, report);

    await prisma.importRun.update({
      where: { id: importRun.id },
      data: {
        status: ImportStatus.COMPLETED,
        stats: {
          csTopicsImported: report.csTopicsImported,
          dsaProblemsImported: report.dsaProblemsImported,
          testCasesImported: report.testCasesImported,
        },
        errors: report.errors,
      },
    });

    console.log('\n=========================================');
    console.log('✅ CONTENT IMPORT COMPLETED SUCCESSFULLY');
    console.log('=========================================');
    console.log(`- CS Fundamentals Topics: ${report.csTopicsImported}`);
    console.log(`- DSA Problems:          ${report.dsaProblemsImported}`);
    console.log(`- Test Cases Created:     ${report.testCasesImported}`);
    console.log(`- Skipped Files:          ${report.skippedFiles.length}`);
    console.log(`- Errors Encountered:     ${report.errors.length}`);
    console.log('=========================================\n');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.importRun.update({
      where: { id: importRun.id },
      data: {
        status: ImportStatus.FAILED,
        errors: [{ error: message }],
      },
    });
    console.error('❌ Content import failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

