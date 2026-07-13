import type { PrismaClient } from "@prisma/client";

export class HrAccessService {
  public constructor(private readonly prisma: PrismaClient) {}

  public async isAllowed(organizationId: string, telegramUserId: string): Promise<boolean> {
    const hrUser = await this.prisma.hrUser.findUnique({
      where: { organizationId_telegramUserId: { organizationId, telegramUserId } },
      select: { isActive: true },
    });
    return hrUser?.isActive === true;
  }
}
