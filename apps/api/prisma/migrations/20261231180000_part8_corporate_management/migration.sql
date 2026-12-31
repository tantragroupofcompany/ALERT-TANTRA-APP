-- ALERT TANTRA — Part 8 Additive Migration
-- Corporate Departments, Announcements, Tasks, Reports, Ticket Messages & Assignments.

ALTER TYPE "SupportTicketStatus" ADD VALUE IF NOT EXISTS 'ASSIGNED';
ALTER TYPE "SupportTicketStatus" ADD VALUE IF NOT EXISTS 'WAITING_FOR_CUSTOMER';
ALTER TYPE "SupportTicketStatus" ADD VALUE IF NOT EXISTS 'ESCALATED';

CREATE TYPE "TicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "CorporateTaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED');

ALTER TABLE "employees"
  ADD COLUMN IF NOT EXISTS "contact_phone_masked" VARCHAR(24),
  ADD COLUMN IF NOT EXISTS "manager_employee_id" UUID,
  ADD COLUMN IF NOT EXISTS "joining_date" TIMESTAMP(3);

ALTER TABLE "support_tickets"
  ADD COLUMN IF NOT EXISTS "priority" "TicketPriority" NOT NULL DEFAULT 'MEDIUM';

CREATE TABLE "corporate_departments" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "corporate_departments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "corporate_departments_code_key" ON "corporate_departments"("code");

CREATE TABLE "corporate_employee_departments" (
    "employee_id" UUID NOT NULL,
    "department_id" UUID NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "corporate_employee_departments_pkey" PRIMARY KEY ("employee_id", "department_id")
);
ALTER TABLE "corporate_employee_departments" ADD CONSTRAINT "corporate_employee_departments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "corporate_employee_departments" ADD CONSTRAINT "corporate_employee_departments_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "corporate_departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "corporate_announcements" (
    "id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "body" TEXT NOT NULL,
    "audience" VARCHAR(40) NOT NULL DEFAULT 'ALL_STAFF',
    "published_by" VARCHAR(100),
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "corporate_announcements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "corporate_tasks" (
    "id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "assigned_employee_id" UUID,
    "department_code" VARCHAR(40),
    "status" "CorporateTaskStatus" NOT NULL DEFAULT 'TODO',
    "due_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "corporate_tasks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "corporate_tasks_status_idx" ON "corporate_tasks"("status");
ALTER TABLE "corporate_tasks" ADD CONSTRAINT "corporate_tasks_assigned_employee_id_fkey" FOREIGN KEY ("assigned_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "corporate_reports" (
    "id" UUID NOT NULL,
    "report_type" VARCHAR(60) NOT NULL,
    "date_filter" VARCHAR(40) NOT NULL,
    "generated_by" VARCHAR(100) NOT NULL,
    "summary_json" JSONB NOT NULL,
    "export_format" VARCHAR(10),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "corporate_reports_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "corporate_reports_report_type_created_at_idx" ON "corporate_reports"("report_type", "created_at");

CREATE TABLE "support_ticket_messages" (
    "id" UUID NOT NULL,
    "ticket_id" UUID NOT NULL,
    "sender_type" VARCHAR(20) NOT NULL,
    "sender_id" VARCHAR(100),
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "message_body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "support_ticket_messages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "support_ticket_messages_ticket_id_created_at_idx" ON "support_ticket_messages"("ticket_id", "created_at");
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "support_ticket_assignments" (
    "id" UUID NOT NULL,
    "ticket_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "assigned_by" VARCHAR(100),
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "support_ticket_assignments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "support_ticket_assignments_ticket_id_idx" ON "support_ticket_assignments"("ticket_id");
ALTER TABLE "support_ticket_assignments" ADD CONSTRAINT "support_ticket_assignments_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
