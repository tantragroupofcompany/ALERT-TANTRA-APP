import { PrismaClient, IntegrationStatus } from '@prisma/client';
import {
  CORPORATE_ROLES,
  CORPORATE_ROLE_DEFINITIONS,
  PERMISSIONS,
  ROLE_PERMISSION_MATRIX,
} from '@alert-tantra/shared';

const prisma = new PrismaClient();

/**
 * Safe idempotent seed for Part 1 reference data ONLY.
 *
 * STRICT RULES:
 * - Zero fake customer records.
 * - Zero fake bank transactions.
 * - Zero hardcoded administrator passwords or secrets.
 * - All banks are explicitly marked NOT_CONFIGURED until authorized agreements exist.
 */
async function main() {
  // 1. Seed Permissions
  for (const code of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: {
        code,
        description: `RBAC permission: ${code}`,
      },
    });
  }

  // 2. Seed all 9 Corporate Roles + RolePermission mappings
  for (const roleCode of CORPORATE_ROLES) {
    const def = CORPORATE_ROLE_DEFINITIONS[roleCode];
    const role = await prisma.role.upsert({
      where: { code: def.code },
      update: {
        displayName: def.displayName,
        tier: def.tier,
        description: def.description,
      },
      create: {
        code: def.code,
        displayName: def.displayName,
        tier: def.tier,
        description: def.description,
        isSystem: true,
      },
    });

    const permissionCodes = ROLE_PERMISSION_MATRIX[roleCode];
    for (const permCode of permissionCodes) {
      const perm = await prisma.permission.findUniqueOrThrow({ where: { code: permCode } });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: perm.id,
        },
      });
    }
  }

  // 3. Seed Reference Bank Directory (all explicitly NOT_CONFIGURED — zero fake live links!)
  const banks = [
    { code: 'SBI', name: 'State Bank of India', shortName: 'SBI' },
    { code: 'HDFC', name: 'HDFC Bank', shortName: 'HDFC' },
    { code: 'ICICI', name: 'ICICI Bank', shortName: 'ICICI' },
    { code: 'AXIS', name: 'Axis Bank', shortName: 'Axis' },
    { code: 'KOTAK', name: 'Kotak Mahindra Bank', shortName: 'Kotak' },
    { code: 'PNB', name: 'Punjab National Bank', shortName: 'PNB' },
    { code: 'BOB', name: 'Bank of Baroda', shortName: 'BoB' },
    { code: 'CANARA', name: 'Canara Bank', shortName: 'Canara' },
  ];

  for (const b of banks) {
    await prisma.bank.upsert({
      where: { code: b.code },
      update: {
        name: b.name,
        shortName: b.shortName,
      },
      create: {
        ...b,
        countryCode: 'IN',
        integrationStatus: IntegrationStatus.NOT_CONFIGURED,
        supportsAa: false,
        supportsWebhook: false,
      },
    });
  }

  // 4. Seed Reference Payment Application Catalog (metadata only)
  const paymentApps = [
    { code: 'PHONEPE', name: 'PhonePe', category: 'UPI_APP' },
    { code: 'GPAY', name: 'Google Pay', category: 'UPI_APP' },
    { code: 'PAYTM', name: 'Paytm', category: 'UPI_APP' },
    { code: 'BHIM', name: 'BHIM UPI', category: 'UPI_APP' },
    { code: 'AMAZON_PAY', name: 'Amazon Pay', category: 'UPI_APP' },
  ];

  for (const app of paymentApps) {
    await prisma.paymentApplication.upsert({
      where: { code: app.code },
      update: { name: app.name },
      create: app,
    });
  }

  // 5. Seed Draft Subscription Plans (isActive=false — no real charging in Part 1)
  const plans = [
    {
      code: 'BASIC_DRAFT',
      name: 'Basic Alerts (Draft)',
      description: 'Planned single-account alert tier. Billing inactive in Part 1.',
      pricePaise: 0,
      billingInterval: 'MONTHLY',
      maxLinkedBanks: 1,
      isActive: false,
    },
    {
      code: 'PLUS_DRAFT',
      name: 'Multi-Bank Plus (Draft)',
      description: 'Planned multi-bank alert tier. Billing inactive in Part 1.',
      pricePaise: 4900,
      billingInterval: 'MONTHLY',
      maxLinkedBanks: 5,
      isActive: false,
    },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
    });
  }

  // 6. Seed Safe Non-Secret System Settings
  const settings = [
    {
      key: 'platform.live_bank_integrations_enabled',
      valueJson: false,
      description: 'Master flag indicating whether any authorized live bank integration is enabled.',
      isPublic: true,
    },
    {
      key: 'platform.aa_framework_enabled',
      valueJson: false,
      description: 'Indicates whether consent-based Account Aggregator integration is active.',
      isPublic: true,
    },
    {
      key: 'platform.part_release',
      valueJson: 'PART_1_FOUNDATION',
      description: 'Current platform release milestone.',
      isPublic: true,
    },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log('Seed completed: reference roles, permissions, banks, payment apps, draft plans, and settings.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
