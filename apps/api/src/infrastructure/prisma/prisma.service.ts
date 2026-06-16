import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    await this.$connect();
    await this.ensureSchemaPatches();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /** Apply lightweight schema patches when formal migrations are out of sync */
  private async ensureSchemaPatches() {
    try {
      await this.$executeRawUnsafe(`
        ALTER TABLE "inventory" ADD COLUMN IF NOT EXISTS "huid" TEXT;
      `);
      await this.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "inventory_huid_key" ON "inventory"("huid");
      `);
      this.logger.log('Database schema patches applied');
    } catch (err) {
      this.logger.warn('Schema patch skipped — run: npx prisma db push --schema=../../prisma/schema.prisma');
      this.logger.warn(err);
    }
  }
}
