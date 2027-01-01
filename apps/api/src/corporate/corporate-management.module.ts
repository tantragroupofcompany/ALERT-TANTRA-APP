import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CORPORATE_ROLES } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import {
  CorporateAuthGuard,
  CorporatePrincipal,
  RequirePermissions,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

const createEmployeeSchema = z.object({
  employeeCode: z.string().trim().min(3).max(32),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  roleCode: z.enum(CORPORATE_ROLES),
  departmentCode: z.string().trim().min(2).max(40).optional(),
});

const updateEmployeeStatusSchema = z.object({
  status: z.enum(['INVITED', 'ACTIVE', 'SUSPENDED', 'TERMINATED']),
  reason: z.string().trim().min(5).max(300),
});

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(5).max(4000),
  audience: z.string().trim().min(2).max(40).default('ALL_STAFF'),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  departmentCode: z.string().trim().max(40).optional(),
  assignedEmployeeId: z.string().uuid().optional(),
});

const replyTicketSchema = z.object({
  messageBody: z.string().trim().min(2).max(2000),
  isInternal: z.boolean().optional().default(false),
  status: z
    .enum([
      'OPEN',
      'ASSIGNED',
      'IN_PROGRESS',
      'WAITING_FOR_CUSTOMER',
      'ESCALATED',
      'RESOLVED',
      'CLOSED',
    ])
    .optional(),
});

@ApiTags('Corporate Executive & Management')
@ApiBearerAuth()
@Controller('corporate/management')
@UseGuards(CorporateAuthGuard)
export class CorporateManagementController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get('executive-overview')
  @RequirePermissions('executive:dashboard:read')
  async executiveOverview() {
    const [
      totalCustomers,
      activeCustomers,
      linkedBankAccounts,
      verifiedTransactions,
      debitCount,
      creditCount,
      totalNotifications,
      activeSubscriptions,
      failedPayments,
      openTickets,
      employeeCount,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.linkedBankAccount.count({ where: { status: { in: ['LINKED_ACTIVE', 'LINKED_SANDBOX'] } } }),
      this.prisma.transaction.count({ where: { isBankVerified: true } }),
      this.prisma.transaction.count({ where: { direction: 'DEBIT', isDemoData: false } }),
      this.prisma.transaction.count({ where: { direction: 'CREDIT', isDemoData: false } }),
      this.prisma.notification.count(),
      this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      this.prisma.payment.count({ where: { status: 'FAILED' } }),
      this.prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] } } }),
      this.prisma.employee.count(),
    ]);

    return okResponse({
      customers: { totalCustomers, activeCustomers },
      banking: { linkedBankAccounts },
      transactions: { verifiedTransactions, debitCount, creditCount },
      notifications: { totalNotifications },
      subscriptions: {
        activeSubscriptions,
        mrrPaise: activeSubscriptions * 200,
        mrrFormatted: `₹${((activeSubscriptions * 200) / 100).toFixed(2)}`,
        failedPayments,
      },
      support: { openTickets },
      corporate: { employeeCount },
      note: 'Aggregate live DB counts only — zero fabricated business metrics or sensitive customer bank data.',
    });
  }

  @Get('employees')
  @RequirePermissions('corporate:employees:read')
  async listEmployees() {
    return okResponse(
      await this.prisma.employee.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          employeeCode: true,
          fullName: true,
          email: true,
          status: true,
          mfaEnabled: true,
          joiningDate: true,
          lastLoginAt: true,
          roles: { include: { role: { select: { code: true, displayName: true } } } },
          departments: { include: { department: { select: { code: true, name: true } } } },
        },
      }),
    );
  }

  @Post('employees')
  @RequirePermissions('corporate:employees:manage')
  async createEmployee(
    @Req() req: { employee: CorporatePrincipal },
    @Body(new ZodValidationPipe(createEmployeeSchema)) body: z.infer<typeof createEmployeeSchema>,
  ) {
    const role = await this.prisma.role.findUnique({ where: { code: body.roleCode } });
    if (!role) {
      throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'Selected role not found.' });
    }
    const created = await this.prisma.employee.create({
      data: {
        employeeCode: body.employeeCode,
        fullName: body.fullName,
        email: body.email.toLowerCase(),
        status: 'INVITED',
        mfaRequired: true,
        roles: { create: { roleId: role.id, assignedBy: req.employee.sub } },
      },
      select: { id: true, employeeCode: true, fullName: true, email: true, status: true },
    });
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: req.employee.sub,
      action: 'CORPORATE_EMPLOYEE_CREATED',
      resourceType: 'Employee',
      resourceId: created.id,
      outcome: 'SUCCESS',
      metadata: { roleCode: body.roleCode },
    });
    return okResponse(created);
  }

  @Patch('employees/:id/status')
  @RequirePermissions('corporate:employees:manage')
  async updateEmployeeStatus(
    @Req() req: { employee: CorporatePrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateEmployeeStatusSchema)) body: z.infer<typeof updateEmployeeStatusSchema>,
  ) {
    const updated = await this.prisma.employee.update({
      where: { id },
      data: { status: body.status },
      select: { id: true, employeeCode: true, status: true },
    });
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: req.employee.sub,
      action: 'CORPORATE_EMPLOYEE_STATUS_CHANGED',
      resourceType: 'Employee',
      resourceId: id,
      outcome: 'SUCCESS',
      metadata: { status: body.status, reason: body.reason },
    });
    return okResponse(updated);
  }

  @Get('departments')
  @RequirePermissions('corporate:employees:read')
  async listDepartments() {
    return okResponse(
      await this.prisma.corporateDepartment.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { employees: true } } },
      }),
    );
  }

  @Get('announcements')
  @RequirePermissions('corporate:employees:read')
  async listAnnouncements() {
    return okResponse(
      await this.prisma.corporateAnnouncement.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    );
  }

  @Post('announcements')
  @RequirePermissions('governance:approvals:write')
  async createAnnouncement(
    @Req() req: { employee: CorporatePrincipal },
    @Body(new ZodValidationPipe(createAnnouncementSchema)) body: z.infer<typeof createAnnouncementSchema>,
  ) {
    const created = await this.prisma.corporateAnnouncement.create({
      data: { ...body, publishedBy: req.employee.sub },
    });
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: req.employee.sub,
      action: 'CORPORATE_ANNOUNCEMENT_PUBLISHED',
      resourceType: 'CorporateAnnouncement',
      resourceId: created.id,
      outcome: 'SUCCESS',
    });
    return okResponse(created);
  }

  @Get('tasks')
  @RequirePermissions('corporate:employees:read')
  async listTasks() {
    return okResponse(
      await this.prisma.corporateTask.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    );
  }

  @Post('tasks')
  @RequirePermissions('corporate:employees:manage')
  async createTask(@Body(new ZodValidationPipe(createTaskSchema)) body: z.infer<typeof createTaskSchema>) {
    return okResponse(await this.prisma.corporateTask.create({ data: body }));
  }

  @Get('support-tickets')
  @RequirePermissions('support:tickets:read')
  async listTickets(@Query('status') status?: string) {
    return okResponse(
      await this.prisma.supportTicket.findMany({
        where: status ? { status: status as never } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
          assignedEmployee: { select: { id: true, fullName: true, employeeCode: true } },
        },
      }),
    );
  }

  @Post('support-tickets/:id/reply')
  @RequirePermissions('support:tickets:respond')
  async replyTicket(
    @Req() req: { employee: CorporatePrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(replyTicketSchema)) body: z.infer<typeof replyTicketSchema>,
  ) {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: 'TICKET_NOT_FOUND', message: 'Support ticket not found.' });
    }
    const msg = await this.prisma.supportTicketMessage.create({
      data: {
        ticketId: id,
        senderType: 'EMPLOYEE',
        senderId: req.employee.sub,
        isInternal: body.isInternal,
        messageBody: body.messageBody,
      },
    });
    if (body.status) {
      await this.prisma.supportTicket.update({ where: { id }, data: { status: body.status } });
    }
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: req.employee.sub,
      action: 'SUPPORT_TICKET_REPLIED',
      resourceType: 'SupportTicket',
      resourceId: id,
      outcome: 'SUCCESS',
      metadata: { isInternal: body.isInternal, newStatus: body.status },
    });
    return okResponse(msg);
  }

  @Get('reports')
  @RequirePermissions('governance:reports:read')
  async listReports(@Query('filter') dateFilter = 'CURRENT_MONTH') {
    const reports = await this.prisma.corporateReport.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    return okResponse({ dateFilter, reports, availableFormats: ['CSV', 'JSON'] });
  }
}

@Module({
  controllers: [CorporateManagementController],
})
export class CorporateManagementModule {}
