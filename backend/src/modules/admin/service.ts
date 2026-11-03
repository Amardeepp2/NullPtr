import { prisma } from '../../config/database.js';
import { ResourceStatus, ReportStatus, Role } from '@prisma/client';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';

export class AdminService {
  async getReportQueue() {
    return prisma.resourceReport.findMany({
      where: { status: ReportStatus.OPEN },
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: {
          select: { id: true, username: true, email: true },
        },
        resource: {
          select: {
            id: true,
            title: true,
            status: true,
            author: { select: { id: true, username: true, email: true } },
          },
        },
      },
    });
  }

  async resolveReport(reportId: string, action: 'DISMISS' | 'HIDE_RESOURCE' | 'REMOVE_RESOURCE') {
    const report = await prisma.resourceReport.findUnique({
      where: { id: reportId },
      include: { resource: true },
    });

    if (!report) throw new NotFoundError('Report not found');

    if (action === 'DISMISS') {
      await prisma.resourceReport.update({
        where: { id: reportId },
        data: { status: ReportStatus.DISMISSED },
      });
      return { message: 'Report dismissed' };
    }

    if (action === 'HIDE_RESOURCE') {
      await prisma.$transaction([
        prisma.resource.update({
          where: { id: report.resourceId },
          data: { status: ResourceStatus.HIDDEN },
        }),
        prisma.resourceReport.update({
          where: { id: reportId },
          data: { status: ReportStatus.RESOLVED },
        }),
      ]);
      return { message: 'Resource hidden and report marked resolved' };
    }

    if (action === 'REMOVE_RESOURCE') {
      await prisma.$transaction([
        prisma.resource.update({
          where: { id: report.resourceId },
          data: { status: ResourceStatus.REMOVED },
        }),
        prisma.resourceReport.update({
          where: { id: reportId },
          data: { status: ReportStatus.RESOLVED },
        }),
      ]);
      return { message: 'Resource removed permanently' };
    }

    throw new BadRequestError('Invalid action');
  }

  async banUser(userId: string, reason: string, adminId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');
    if (user.role === Role.ADMIN) throw new BadRequestError('Cannot ban an administrator');

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { isBanned: true },
      }),
      prisma.userBan.create({
        data: {
          userId,
          reason,
          bannedById: adminId,
        },
      }),
      // Revoke all sessions
      prisma.refreshToken.updateMany({
        where: { userId },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: `User ${user.username} has been banned.` };
  }

  async unbanUser(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    await prisma.user.update({
      where: { id: userId },
      data: { isBanned: false },
    });

    return { message: `User ${user.username} unbanned successfully.` };
  }

  async listUsers(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where = search
      ? {
          OR: [
            { username: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          institute: true,
          isVerified: true,
          isBanned: true,
          createdAt: true,
          _count: {
            select: { submissions: true, resources: true },
          },
        },
      }),
    ]);

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items: users,
    };
  }

  async getPlatformStats() {
    const [totalUsers, totalProblems, totalSubmissions, totalResources, openReports] =
      await Promise.all([
        prisma.user.count(),
        prisma.problem.count(),
        prisma.submission.count(),
        prisma.resource.count({ where: { status: ResourceStatus.ACTIVE } }),
        prisma.resourceReport.count({ where: { status: ReportStatus.OPEN } }),
      ]);

    return {
      totalUsers,
      totalProblems,
      totalSubmissions,
      totalResources,
      openReports,
    };
  }

  async getImportRuns() {
    return prisma.importRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}

export const adminService = new AdminService();

