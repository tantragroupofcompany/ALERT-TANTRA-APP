import { randomBytes } from 'node:crypto';
import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createSupportTicketSchema, type CreateSupportTicketInput } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@ApiTags('Help & Support')
@ApiBearerAuth()
@Controller('support/tickets')
@UseGuards(CustomerAuthGuard)
export class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async listMine(@Req() req: { customer: CustomerPrincipal }) {
    const tickets = await this.prisma.supportTicket.findMany({
      where: { userId: req.customer.sub },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse(tickets);
  }

  @Post()
  async create(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(createSupportTicketSchema)) body: CreateSupportTicketInput,
  ) {
    const ticketNumber = `AT-${randomBytes(4).toString('hex').toUpperCase()}`;
    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: req.customer.sub,
        category: body.category,
        subject: body.subject,
        description: body.description,
      },
    });
    return okResponse(ticket);
  }
}

@Module({
  controllers: [SupportController],
})
export class SupportModule {}
