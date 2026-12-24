import fs from 'fs';
import path from 'path';
import { PrismaClient, Role, ResourceStatus, VoteValue } from '@prisma/client';

const prisma = new PrismaClient();

interface LegacyUser {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  institute?: string;
  profile_photo?: string;
  is_verified?: number;
  is_banned?: number;
}

interface LegacyNote {
  id: number;
  user_id: number;
  title: string;
  description: string;
  file_url?: string;
  file_type?: string;
  allow_public_author?: number;
  is_hidden?: number;
  views?: number;
}

interface LegacyVote {
  user_id: number;
  note_id: number;
  vote_type: 'upvote' | 'downvote';
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');

  console.log(`\n🔄 [KNest Migration Script] Starting migration... ${isDryRun ? '(DRY RUN MODE)' : ''}`);

  const dumpDir = path.resolve(process.cwd(), '../legacy_dump');
  if (!fs.existsSync(dumpDir)) {
    console.log(`ℹ️ No 'legacy_dump/' folder detected. Place exported users.json, notes.json, and votes.json in '../legacy_dump/'.`);
  }

  // Sample or detected file paths
  const usersFile = path.join(dumpDir, 'users.json');
  const notesFile = path.join(dumpDir, 'notes.json');
  const votesFile = path.join(dumpDir, 'votes.json');

  let legacyUsers: LegacyUser[] = [];
  let legacyNotes: LegacyNote[] = [];
  let legacyVotes: LegacyVote[] = [];

  if (fs.existsSync(usersFile)) {
    legacyUsers = JSON.parse(fs.readFileSync(usersFile, 'utf-8'));
  }
  if (fs.existsSync(notesFile)) {
    legacyNotes = JSON.parse(fs.readFileSync(notesFile, 'utf-8'));
  }
  if (fs.existsSync(votesFile)) {
    legacyVotes = JSON.parse(fs.readFileSync(votesFile, 'utf-8'));
  }

  console.log(`Found: ${legacyUsers.length} users, ${legacyNotes.length} notes, ${legacyVotes.length} votes to process.`);

  const idMap = {
    users: new Map<number, string>(),
    notes: new Map<number, string>(),
  };

  // 1. Migrate Users
  let usersMigrated = 0;
  for (const u of legacyUsers) {
    if (!u.email || !u.username) continue;

    if (!isDryRun) {
      const user = await prisma.user.upsert({
        where: { email: u.email },
        update: {
          username: u.username,
          institute: u.institute,
          avatarUrl: u.profile_photo,
          isVerified: Boolean(u.is_verified),
          isBanned: Boolean(u.is_banned),
        },
        create: {
          email: u.email,
          username: u.username,
          passwordHash: u.password_hash || '$2b$10$placeholderForMigrationOnly1234567890',
          institute: u.institute,
          avatarUrl: u.profile_photo || `https://api.dicebear.com/7.x/identicon/svg?seed=${u.username}`,
          role: Role.USER,
          isVerified: Boolean(u.is_verified),
          isBanned: Boolean(u.is_banned),
        },
      });
      idMap.users.set(u.id, user.id);
    }
    usersMigrated++;
  }

  // 2. Migrate Notes -> Resources
  let notesMigrated = 0;
  for (const n of legacyNotes) {
    const authorId = idMap.users.get(n.user_id);
    if (!authorId && !isDryRun) continue;

    if (!isDryRun) {
      const resource = await prisma.resource.create({
        data: {
          authorId: authorId!,
          title: n.title,
          description: n.description,
          fileUrl: n.file_url || 'https://via.placeholder.com/file',
          fileType: n.file_type || 'application/pdf',
          fileSize: 1024,
          showAuthor: n.allow_public_author !== 0,
          views: n.views || 0,
          status: n.is_hidden ? ResourceStatus.HIDDEN : ResourceStatus.ACTIVE,
        },
      });
      idMap.notes.set(n.id, resource.id);
    }
    notesMigrated++;
  }

  // 3. Migrate Votes
  let votesMigrated = 0;
  for (const v of legacyVotes) {
    const userId = idMap.users.get(v.user_id);
    const resourceId = idMap.notes.get(v.note_id);

    if (userId && resourceId && !isDryRun) {
      await prisma.resourceVote.upsert({
        where: { userId_resourceId: { userId, resourceId } },
        update: { value: v.vote_type === 'upvote' ? VoteValue.UP : VoteValue.DOWN },
        create: {
          userId,
          resourceId,
          value: v.vote_type === 'upvote' ? VoteValue.UP : VoteValue.DOWN,
        },
      });
      votesMigrated++;
    }
  }

  console.log(`\n=========================================`);
  console.log(`✅ KNest Migration Completed ${isDryRun ? '(Simulation Only)' : 'Successfully'}`);
  console.log(`- Users processed:    ${usersMigrated}`);
  console.log(`- Notes -> Resources: ${notesMigrated}`);
  console.log(`- Votes Migrated:     ${votesMigrated}`);
  console.log(`=========================================\n`);
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

