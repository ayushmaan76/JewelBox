import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class RatesService {
  constructor(private prisma: PrismaService) {}

  async getToday(branchId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const rate = await this.prisma.goldRate.findUnique({
      where: { branchId_date: { branchId, date: today } },
    });
    if (rate) return rate;
    return {
      gold24k: 0,
      gold22k: 0,
      gold18k: 0,
      silver: 0,
      platinum: 0,
    };
  }

  async upsertToday(branchId: string, data: Record<string, number>) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.prisma.goldRate.upsert({
      where: { branchId_date: { branchId, date: today } },
      update: {
        gold24k: data.gold24k,
        gold22k: data.gold22k,
        gold18k: data.gold18k,
        silver: data.silver,
        platinum: data.platinum,
      },
      create: {
        branchId,
        date: today,
        gold24k: data.gold24k,
        gold22k: data.gold22k,
        gold18k: data.gold18k,
        silver: data.silver,
        platinum: data.platinum,
      },
    });
  }

  history(branchId: string, limit = 30) {
    return this.prisma.goldRate.findMany({
      where: { branchId },
      orderBy: { date: 'desc' },
      take: limit,
    });
  }
}
