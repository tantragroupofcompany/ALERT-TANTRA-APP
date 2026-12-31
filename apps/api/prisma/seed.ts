import { PrismaClient, IntegrationStatus, BankAvailabilityStatus } from '@prisma/client';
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

  // 3. Seed Bank Categories & Categorized Reference Bank Directory
  // IMPORTANT: ZERO banks are falsely marked AVAILABLE — awaiting authorized agreements.
  const categories = [
    { code: 'PUBLIC_SECTOR', displayName: 'Public Sector Banks', displayOrder: 1 },
    { code: 'PRIVATE_SECTOR', displayName: 'Private Sector Banks', displayOrder: 2 },
    { code: 'SMALL_FINANCE', displayName: 'Small Finance Banks', displayOrder: 3 },
    { code: 'PAYMENTS_BANK', displayName: 'Payments Banks', displayOrder: 4 },
    { code: 'COOPERATIVE', displayName: 'Cooperative Banks', displayOrder: 5 },
    { code: 'OTHER_FI', displayName: 'Other Financial Institutions', displayOrder: 6 },
  ];

  const categoryIds = new Map<string, string>();
  for (const cat of categories) {
    const saved = await prisma.bankCategory.upsert({
      where: { code: cat.code },
      update: { displayName: cat.displayName, displayOrder: cat.displayOrder },
      create: cat,
    });
    categoryIds.set(cat.code, saved.id);
  }

  const banks = [
    { code: 'SBI', name: 'State Bank of India', shortName: 'SBI', category: 'PUBLIC_SECTOR', status: BankAvailabilityStatus.INTEGRATION_PENDING },
    { code: 'PNB', name: 'Punjab National Bank', shortName: 'PNB', category: 'PUBLIC_SECTOR', status: BankAvailabilityStatus.INTEGRATION_PENDING },
    { code: 'BOB', name: 'Bank of Baroda', shortName: 'BoB', category: 'PUBLIC_SECTOR', status: BankAvailabilityStatus.COMING_SOON },
    { code: 'CANARA', name: 'Canara Bank', shortName: 'Canara', category: 'PUBLIC_SECTOR', status: BankAvailabilityStatus.COMING_SOON },
    { code: 'HDFC', name: 'HDFC Bank', shortName: 'HDFC', category: 'PRIVATE_SECTOR', status: BankAvailabilityStatus.INTEGRATION_PENDING },
    { code: 'ICICI', name: 'ICICI Bank', shortName: 'ICICI', category: 'PRIVATE_SECTOR', status: BankAvailabilityStatus.INTEGRATION_PENDING },
    { code: 'AXIS', name: 'Axis Bank', shortName: 'Axis', category: 'PRIVATE_SECTOR', status: BankAvailabilityStatus.INTEGRATION_PENDING },
    { code: 'KOTAK', name: 'Kotak Mahindra Bank', shortName: 'Kotak', category: 'PRIVATE_SECTOR', status: BankAvailabilityStatus.COMING_SOON },
    { code: 'AU_SFB', name: 'AU Small Finance Bank', shortName: 'AU SFB', category: 'SMALL_FINANCE', status: BankAvailabilityStatus.COMING_SOON },
    { code: 'EQUITAS', name: 'Equitas Small Finance Bank', shortName: 'Equitas', category: 'SMALL_FINANCE', status: BankAvailabilityStatus.NOT_SUPPORTED },
    { code: 'AIRTEL_PB', name: 'Airtel Payments Bank', shortName: 'Airtel PB', category: 'PAYMENTS_BANK', status: BankAvailabilityStatus.COMING_SOON },
    { code: 'IPPB', name: 'India Post Payments Bank', shortName: 'IPPB', category: 'PAYMENTS_BANK', status: BankAvailabilityStatus.NOT_SUPPORTED },
    { code: 'SARASWAT', name: 'Saraswat Cooperative Bank', shortName: 'Saraswat', category: 'COOPERATIVE', status: BankAvailabilityStatus.NOT_SUPPORTED },
  ];

  const now = new Date();
  for (const b of banks) {
    await prisma.bank.upsert({
      where: { code: b.code },
      update: {
        name: b.name,
        shortName: b.shortName,
        categoryId: categoryIds.get(b.category),
        availabilityStatus: b.status,
        supportedIntegration: 'AA_PARTNER_PENDING',
        lastStatusUpdatedAt: now,
      },
      create: {
        code: b.code,
        name: b.name,
        shortName: b.shortName,
        categoryId: categoryIds.get(b.category),
        countryCode: 'IN',
        integrationStatus: IntegrationStatus.NOT_CONFIGURED,
        availabilityStatus: b.status,
        supportedIntegration: 'AA_PARTNER_PENDING',
        lastStatusUpdatedAt: now,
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

  // 5. Seed ALERT TANTRA Monthly Plan (₹2/month, INR) + legacy draft records
  const plans = [
    {
      code: 'ALERT_TANTRA_MONTHLY',
      name: 'ALERT TANTRA Monthly',
      description:
        'Independent transaction alert subscription — ₹2/month (INR). Live charging requires configured payment gateway credentials.',
      pricePaise: 200,
      billingInterval: 'MONTHLY',
      maxLinkedBanks: 5,
      isActive: true,
    },
    {
      code: 'BASIC_DRAFT',
      name: 'Basic Alerts (Draft)',
      description: 'Legacy draft tier retained for compatibility.',
      pricePaise: 0,
      billingInterval: 'MONTHLY',
      maxLinkedBanks: 1,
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
  const departments = [
    { code: 'EXECUTIVE', name: 'Executive Leadership' },
    { code: 'FINANCE', name: 'Finance & Billing' },
    { code: 'OPERATIONS', name: 'Banking & Integration Operations' },
    { code: 'SUPPORT', name: 'Customer Support' },
    { code: 'SECURITY', name: 'Information Security' },
    { code: 'COMPLIANCE', name: 'Risk & Compliance' },
    { code: 'ENGINEERING', name: 'Platform Engineering' },
  ];
  for (const dept of departments) {
    await prisma.corporateDepartment.upsert({
      where: { code: dept.code },
      update: { name: dept.name },
      create: dept,
    });
  }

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
