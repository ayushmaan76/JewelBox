import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  getCompany(branchId: string) {
    return this.prisma.setting.findUnique({
      where: { branchId_key: { branchId, key: 'company' } },
    });
  }

  updateCompany(branchId: string, value: Record<string, unknown>) {
    return this.prisma.setting.upsert({
      where: { branchId_key: { branchId, key: 'company' } },
      update: { value: value as never },
      create: { branchId, key: 'company', value: value as never },
    });
  }

  listUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        branch: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
