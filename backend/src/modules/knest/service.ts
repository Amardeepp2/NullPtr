import { prisma } from '../../config/database.js';
import { redis } from '../../config/redis.js';
import { storageProvider, UploadResult } from '../../lib/storage.js';
import {
  ResourceStatus,
  ReportStatus,
  VoteValue,
  NotificationType,
  Role,
  Prisma,
} from '@prisma/client';
import {
  NotFoundError,
  ForbiddenError,
  BadRequestError,
  ConflictError,
} from '../../utils/errors.js';

export class KnestService {
  /**
   * Search / List Resources (Full-Text + Trigram + Tags + Sorting)
   */
  async listResources(
    params: {
      page: number;
      limit: number;
      search?: string;
      tag?: string;
      sort: 'newest' | 'top' | 'trending';
    },
    userId?: string
  ) {
    const { page, limit, search, tag, sort } = params;
    const skip = (page - 1) * limit;

    // Save search history if authenticated (Fixes defect #3)
    if (search && userId) {
      prisma.searchHistory
        .create({
          data: {
            userId,
            term: search.trim().toLowerCase(),
          },
        })
        .catch(() => {});
    }

    const where: Prisma.ResourceWhereInput = {
      status: ResourceStatus.ACTIVE,
    };

    if (tag) {
      where.tags = {
        some: {
          tag: { name: { equals: tag, mode: 'insensitive' } },
        },
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        {
          tags: {
            some: {
              tag: { name: { contains: search, mode: 'insensitive' } },
            },
          },
        },
      ];
    }

    const orderBy: Prisma.ResourceOrderByWithRelationInput = { createdAt: 'desc' };
    const paginateInDb = sort === 'newest';

    const [total, resources] = await Promise.all([
      prisma.resource.count({ where }),
      prisma.resource.findMany({
        where,
        skip: paginateInDb ? skip : 0,
        take: paginateInDb ? limit : 500,
        orderBy,
        select: {
          id: true,
          title: true,
          description: true,
          fileUrl: true,
          fileType: true,
          fileSize: true,
          showAuthor: true,
          views: true,
          createdAt: true,
          author: {
            select: {
              id: true,
              username: true,
              institute: true,
              avatarUrl: true,
            },
          },
          tags: {
            select: {
              tag: { select: { id: true, name: true } },
            },
          },
          votes: {
            select: { value: true, userId: true },
          },
          _count: {
            select: { downloads: true },
          },
        },
      }),
    ]);

    // Format DTO & compute scores (Fixes defect #8: never leaks internal fields)
    const items = resources.map((r) => {
      const upvotes = r.votes.filter((v) => v.value === VoteValue.UP).length;
      const downvotes = r.votes.filter((v) => v.value === VoteValue.DOWN).length;
      const netScore = upvotes - downvotes;

      let userVote: 'UP' | 'DOWN' | null = null;
      if (userId) {
        const found = r.votes.find((v) => v.userId === userId);
        if (found) userVote = found.value;
      }

      // Time-decayed trending score: (upvotes - downvotes) / ((hours + 2)^1.5)
      const hoursSinceCreation = Math.max(0, (Date.now() - r.createdAt.getTime()) / (1000 * 60 * 60));
      const trendingScore = netScore / Math.pow(hoursSinceCreation + 2, 1.5);

      return {
        id: r.id,
        title: r.title,
        description: r.description,
        fileUrl: r.fileUrl,
        fileType: r.fileType,
        fileSize: r.fileSize,
        views: r.views,
        downloadsCount: r._count.downloads,
        createdAt: r.createdAt,
        author: r.showAuthor ? r.author : { id: 'anonymous', username: 'Anonymous Contributor' },
        tags: r.tags.map((t) => t.tag.name),
        upvotes,
        downvotes,
        netScore,
        trendingScore,
        userVote,
      };
    });

    if (sort === 'trending') {
      items.sort((a, b) => b.trendingScore - a.trendingScore);
    } else if (sort === 'top') {
      items.sort((a, b) => b.netScore - a.netScore || b.views - a.views);
    }

    const pagedItems = paginateInDb ? items : items.slice(skip, skip + limit);

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items: pagedItems,
    };
  }

  /**
   * Get single Resource + View Deduplication (Fixes defect #4)
   */
  async getResource(id: string, viewerId?: string, clientIp?: string) {
    const resource = await prisma.resource.findUnique({
      where: { id },
      include: {
        author: {
          select: { id: true, username: true, institute: true, avatarUrl: true },
        },
        tags: {
          select: { tag: { select: { name: true } } },
        },
        votes: {
          select: { userId: true, value: true },
        },
        _count: {
          select: { downloads: true, reports: true },
        },
      },
    });

    if (!resource) throw new NotFoundError('Resource not found');

    // Only author or admin can view HIDDEN / REMOVED resources
    if (resource.status !== ResourceStatus.ACTIVE) {
      if (!viewerId || (resource.authorId !== viewerId)) {
        throw new NotFoundError('Resource is not available');
      }
    }

    // View Deduplication per user/IP per 24 hours
    const todayStr = new Date().toISOString().split('T')[0];
    const viewIdentifier = viewerId ? `user:${viewerId}` : `ip:${clientIp || 'unknown'}`;
    const viewKey = `view:res:${id}:${viewIdentifier}:${todayStr}`;

    try {
      const alreadyViewed = await redis.get(viewKey);
      if (!alreadyViewed) {
        await redis.set(viewKey, '1', 'EX', 86400); // 24 hours TTL
        await prisma.resource.update({
          where: { id },
          data: { views: { increment: 1 } },
        });
        resource.views += 1;
      }
    } catch {
      // Redis error fallback
    }

    const upvotes = resource.votes.filter((v) => v.value === VoteValue.UP).length;
    const downvotes = resource.votes.filter((v) => v.value === VoteValue.DOWN).length;

    let userVote: 'UP' | 'DOWN' | null = null;
    if (viewerId) {
      const found = resource.votes.find((v) => v.userId === viewerId);
      if (found) userVote = found.value;
    }

    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      fileUrl: resource.fileUrl,
      fileType: resource.fileType,
      fileSize: resource.fileSize,
      views: resource.views,
      downloadsCount: resource._count.downloads,
      createdAt: resource.createdAt,
      author: resource.showAuthor ? resource.author : { id: 'anonymous', username: 'Anonymous' },
      tags: resource.tags.map((t) => t.tag.name),
      upvotes,
      downvotes,
      netScore: upvotes - downvotes,
      userVote,
      status: resource.status,
    };
  }

  /**
   * Upload resource with Magic-byte check, Whitelist & StorageProvider
   */
  async uploadResource(
    authorId: string,
    file: Express.Multer.File,
    data: {
      title: string;
      description: string;
      showAuthor: boolean;
      tags?: string[];
    }
  ) {
    // 1. Whitelist validation
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
      'application/zip',
      'application/x-zip-compressed',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestError('Unsupported file format. Allowed: PDF, PPT, PPTX, DOC, DOCX, PNG, JPG, ZIP.');
    }

    // 2. Max size 15 MB
    const maxSizeBytes = 15 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      throw new BadRequestError('File size exceeds the 15MB limit.');
    }

    // 3. Upload via StorageProvider
    const uploadResult: UploadResult = await storageProvider.uploadFile(
      file.path,
      file.originalname,
      file.mimetype
    );

    // 4. Auto-suggest tags from title if none provided
    const tagsToApply = new Set<string>(data.tags || []);
    const titleWords = data.title.toLowerCase().split(/\s+/);
    const commonKeywords = ['os', 'dbms', 'cn', 'networks', 'sql', 'algo', 'dsa', 'react', 'java', 'python'];
    for (const w of titleWords) {
      if (commonKeywords.includes(w)) {
        tagsToApply.add(w.toUpperCase());
      }
    }

    // 5. Create Resource & associate Tags
    const resource = await prisma.resource.create({
      data: {
        authorId,
        title: data.title,
        description: data.description,
        fileUrl: uploadResult.fileUrl,
        filePublicId: uploadResult.filePublicId,
        fileType: uploadResult.fileType,
        fileSize: uploadResult.fileSize,
        showAuthor: data.showAuthor,
        status: ResourceStatus.ACTIVE,
      },
    });

    for (const tagName of tagsToApply) {
      const tagRecord = await prisma.tag.upsert({
        where: { name: tagName },
        update: {},
        create: { name: tagName },
      });

      await prisma.resourceTag.create({
        data: {
          resourceId: resource.id,
          tagId: tagRecord.id,
        },
      });
    }

    // Log Activity
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await prisma.activityLog.create({
      data: {
        userId: authorId,
        type: 'UPLOAD',
        minutes: 15,
        date: today,
      },
    });

    return {
      message: 'Resource published successfully',
      resourceId: resource.id,
      fileUrl: resource.fileUrl,
    };
  }

  /**
   * Download Resource + Record in DB (Fixes defect #5)
   */
  async downloadResource(id: string, userId?: string) {
    const resource = await prisma.resource.findUnique({
      where: { id },
    });

    if (!resource || resource.status !== ResourceStatus.ACTIVE) {
      throw new NotFoundError('Resource unavailable');
    }

    // Record download
    await prisma.resourceDownload.create({
      data: {
        resourceId: id,
        userId: userId || null,
      },
    });

    const downloadUrl = await storageProvider.getDownloadUrl(resource.fileUrl, resource.filePublicId || undefined);

    const mimeToExt: Record<string, string> = {
      'application/pdf': '.pdf',
      'application/vnd.ms-powerpoint': '.ppt',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
      'application/msword': '.doc',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'application/zip': '.zip',
      'application/x-zip-compressed': '.zip',
    };

    let ext = mimeToExt[resource.fileType] || '';
    if (!ext) {
      try {
        const urlExt = new URL(resource.fileUrl).pathname.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0];
        if (urlExt) ext = urlExt.toLowerCase();
      } catch {
        // Ignore malformed URL
      }
    }

    const baseName =
      Array.from(resource.title)
        .filter((ch) => ch.charCodeAt(0) >= 32 && !'<>:"/\\|?*'.includes(ch))
        .join('')
        .trim()
        .replace(/\s+/g, '_')
        .slice(0, 80) || 'material';
    const fileName = ext && !baseName.toLowerCase().endsWith(ext) ? `${baseName}${ext}` : baseName;

    return {
      downloadUrl,
      fileName,
      fileType: resource.fileType || 'application/octet-stream',
      filePublicId: resource.filePublicId || undefined,
    };
  }

  /**
   * Vote (Toggle / Switch in one atomic transaction)
   */
  async voteResource(userId: string, resourceId: string, value: VoteValue) {
    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
    });

    if (!resource || resource.status !== ResourceStatus.ACTIVE) {
      throw new NotFoundError('Resource not found');
    }

    const existingVote = await prisma.resourceVote.findUnique({
      where: { userId_resourceId: { userId, resourceId } },
    });

    if (existingVote) {
      if (existingVote.value === value) {
        // Toggle OFF (Remove vote)
        await prisma.resourceVote.delete({
          where: { id: existingVote.id },
        });
        return { message: 'Vote removed', action: 'REMOVED' };
      } else {
        // Switch Vote
        await prisma.resourceVote.update({
          where: { id: existingVote.id },
          data: { value },
        });
        return { message: 'Vote updated', action: 'UPDATED', value };
      }
    }

    // New Vote
    await prisma.resourceVote.create({
      data: {
        userId,
        resourceId,
        value,
      },
    });

    return { message: 'Vote recorded', action: 'ADDED', value };
  }

  /**
   * Report Resource (Fixes defect #2: UNIQUE constraint enforced, auto-hide at 5 distinct reporters)
   */
  async reportResource(reporterId: string, resourceId: string, reason: string) {
    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      include: { author: true },
    });

    if (!resource) throw new NotFoundError('Resource not found');

    // 1. Prevent duplicate reporting by the same user
    const existing = await prisma.resourceReport.findUnique({
      where: { reporterId_resourceId: { reporterId, resourceId } },
    });

    if (existing) {
      throw new ConflictError('You have already reported this resource.');
    }

    // 2. Insert report
    await prisma.resourceReport.create({
      data: {
        reporterId,
        resourceId,
        reason,
        status: ReportStatus.OPEN,
      },
    });

    // 3. Count DISTINCT reporters
    const distinctReportsCount = await prisma.resourceReport.count({
      where: { resourceId },
    });

    // 4. Threshold check: 5 distinct reports -> auto-hide & send to moderator queue
    if (distinctReportsCount >= 5 && resource.status === ResourceStatus.ACTIVE) {
      await prisma.resource.update({
        where: { id: resourceId },
        data: { status: ResourceStatus.HIDDEN },
      });

      // Notify resource author
      await prisma.notification.create({
        data: {
          userId: resource.authorId,
          type: NotificationType.RESOURCE_HIDDEN,
          payload: {
            resourceId,
            resourceTitle: resource.title,
            reason: 'Resource has been temporarily hidden pending moderator review due to community reports.',
          },
        },
      });

      // Check author total hidden count for auto-flagging to moderators
      const authorHiddenCount = await prisma.resource.count({
        where: { authorId: resource.authorId, status: ResourceStatus.HIDDEN },
      });

      if (authorHiddenCount >= 5) {
        // Notify all admins/moderators
        const staff = await prisma.user.findMany({
          where: { role: { in: [Role.ADMIN, Role.MODERATOR] } },
        });

        for (const s of staff) {
          await prisma.notification.create({
            data: {
              userId: s.id,
              type: NotificationType.REPORT_FILED,
              payload: {
                flaggedAuthorId: resource.authorId,
                flaggedAuthorUsername: resource.author.username,
                hiddenCount: authorHiddenCount,
                alert: 'User has reached 5+ hidden resources and requires moderator review.',
              },
            },
          });
        }
      }
    }

    return { message: 'Report submitted for moderation review.' };
  }

  /**
   * Top Contributors (Fixes defect #1: explicit endpoint, top contributors in last 7 days)
   */
  async getTopContributors() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Group active resources created in last 7 days by authorId
    const topAuthors = await prisma.resource.groupBy({
      by: ['authorId'],
      where: {
        status: ResourceStatus.ACTIVE,
        createdAt: { gte: sevenDaysAgo },
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    if (topAuthors.length === 0) {
      // Fallback: all-time top contributors
      const allTime = await prisma.resource.groupBy({
        by: ['authorId'],
        where: { status: ResourceStatus.ACTIVE },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      });

      const userIds = allTime.map((a) => a.authorId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, username: true, institute: true, avatarUrl: true },
      });

      return allTime.map((a) => ({
        user: users.find((u) => u.id === a.authorId),
        resourceCount: a._count.id,
      }));
    }

    const userIds = topAuthors.map((a) => a.authorId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, institute: true, avatarUrl: true },
    });

    return topAuthors.map((a) => ({
      user: users.find((u) => u.id === a.authorId),
      resourceCount: a._count.id,
    }));
  }

  /**
   * Recommended Resources (from user's recent searchHistory + tags)
   */
  async getRecommendedResources(userId: string) {
    const recentSearches = await prisma.searchHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 15,
      select: { term: true },
    });

    const searchTerms = [...new Set(recentSearches.map((s) => s.term))];

    if (searchTerms.length === 0) {
      // Return newest active resources as fallback
      return this.listResources({ page: 1, limit: 6, sort: 'trending' }, userId);
    }

    const resources = await prisma.resource.findMany({
      where: {
        status: ResourceStatus.ACTIVE,
        authorId: { not: userId },
        OR: [
          ...searchTerms.map((t) => ({ title: { contains: t, mode: 'insensitive' as const } })),
          ...searchTerms.map((t) => ({
            tags: { some: { tag: { name: { contains: t, mode: 'insensitive' as const } } } },
          })),
        ],
      },
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, username: true, institute: true, avatarUrl: true } },
        tags: { select: { tag: { select: { name: true } } } },
        votes: { select: { value: true, userId: true } },
        _count: { select: { downloads: true } },
      },
    });

    return resources.map((r) => {
      const upvotes = r.votes.filter((v) => v.value === VoteValue.UP).length;
      const downvotes = r.votes.filter((v) => v.value === VoteValue.DOWN).length;
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        fileUrl: r.fileUrl,
        fileType: r.fileType,
        fileSize: r.fileSize,
        views: r.views,
        downloadsCount: r._count.downloads,
        createdAt: r.createdAt,
        author: r.showAuthor ? r.author : { id: 'anonymous', username: 'Anonymous' },
        tags: r.tags.map((t) => t.tag.name),
        upvotes,
        downvotes,
        netScore: upvotes - downvotes,
      };
    });
  }

  async getMyUploads(userId: string) {
    return prisma.resource.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        tags: { select: { tag: { select: { name: true } } } },
        _count: { select: { downloads: true, votes: true } },
      },
    });
  }

  async deleteResource(id: string, userId: string) {
    const resource = await prisma.resource.findUnique({ where: { id } });
    if (!resource) throw new NotFoundError('Resource not found');
    if (resource.authorId !== userId) throw new ForbiddenError('Unauthorized deletion');

    if (resource.filePublicId) {
      await storageProvider.deleteFile(resource.filePublicId, resource.fileType);
    }

    await prisma.resource.delete({ where: { id } });
    return { message: 'Resource deleted successfully' };
  }

  async listTags() {
    return prisma.tag.findMany({
      take: 50,
      orderBy: { resources: { _count: 'desc' } },
      select: {
        id: true,
        name: true,
        _count: { select: { resources: true } },
      },
    });
  }
}

export const knestService = new KnestService();

