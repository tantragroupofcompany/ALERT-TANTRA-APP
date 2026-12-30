/**
 * Corporate RBAC foundation for ALERT TANTRA.
 * Implements strict least-privilege access control across all 9 required roles.
 * Executive roles (Founder, CEO & MD, Chairman) are intentionally separate identities.
 */

export const CORPORATE_ROLES = [
  'FOUNDER',
  'CEO_MD',
  'CHAIRMAN',
  'SUPER_ADMIN',
  'OPERATIONS_ADMIN',
  'FINANCE_ADMIN',
  'TECHNICAL_ADMIN',
  'SECURITY_ADMIN',
  'CUSTOMER_SUPPORT',
] as const;

export type CorporateRoleCode = (typeof CORPORATE_ROLES)[number];

export interface CorporateRoleDefinition {
  code: CorporateRoleCode;
  displayName: string;
  tier: 'EXECUTIVE' | 'ADMIN' | 'OPERATIONS' | 'SUPPORT';
  description: string;
  requiresMfa: true;
  canAccessCustomerFinancialData: boolean;
}

export const PERMISSIONS = [
  // Executive & Governance
  'executive:dashboard:read',
  'governance:reports:read',
  'governance:approvals:write',

  // Corporate Staff & Roles
  'corporate:employees:read',
  'corporate:employees:manage',
  'corporate:roles:read',
  'corporate:roles:manage',

  // Customer Metadata (non-financial)
  'customers:profile:read_masked',
  'customers:accounts:status_read',
  'customers:suspend',

  // Financial Data (STRICTLY restricted — never unrestricted employee access)
  'finance:subscriptions:read',
  'finance:payments:read',
  'finance:refunds:initiate',
  'finance:refunds:approve',
  'finance:plans:manage',

  // Operations & Partners
  'ops:banks:manage',
  'ops:partners:read',
  'ops:partners:manage',
  'ops:notifications:metrics_read',

  // Technical & System
  'tech:system:health_read',
  'tech:settings:read',
  'tech:settings:manage',
  'tech:webhooks:read_redacted',

  // Security & Audit
  'security:audit_logs:read',
  'security:events:read',
  'security:sessions:revoke',
  'security:policies:manage',

  // Customer Support
  'support:tickets:read',
  'support:tickets:respond',
  'support:tickets:escalate',
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number];

export const CORPORATE_ROLE_DEFINITIONS: Record<CorporateRoleCode, CorporateRoleDefinition> = {
  FOUNDER: {
    code: 'FOUNDER',
    displayName: 'Founder',
    tier: 'EXECUTIVE',
    description:
      'Executive oversight, strategic governance, high-level KPIs, and audit visibility. No raw customer bank ledger access.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  CEO_MD: {
    code: 'CEO_MD',
    displayName: 'CEO & MD',
    tier: 'EXECUTIVE',
    description:
      'Chief Executive Officer & Managing Director. Operational & business governance without direct customer banking access.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  CHAIRMAN: {
    code: 'CHAIRMAN',
    displayName: 'Chairman',
    tier: 'EXECUTIVE',
    description:
      'Board governance, compliance oversight, and executive reporting with read-only audit visibility.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  SUPER_ADMIN: {
    code: 'SUPER_ADMIN',
    displayName: 'Super Admin',
    tier: 'ADMIN',
    description:
      'Platform administration, role assignment, and operational governance. Customer financial transactions remain isolated.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  OPERATIONS_ADMIN: {
    code: 'OPERATIONS_ADMIN',
    displayName: 'Operations Admin',
    tier: 'OPERATIONS',
    description:
      'Bank directory, partner onboarding metadata, and notification delivery metrics management.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  FINANCE_ADMIN: {
    code: 'FINANCE_ADMIN',
    displayName: 'Finance Admin',
    tier: 'ADMIN',
    description:
      'Manages ALERT TANTRA subscription plans, billing invoices, and refund workflows (NOT customer bank transactions).',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  TECHNICAL_ADMIN: {
    code: 'TECHNICAL_ADMIN',
    displayName: 'Technical Admin',
    tier: 'ADMIN',
    description:
      'System health, non-secret configuration, and redacted webhook monitoring.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  SECURITY_ADMIN: {
    code: 'SECURITY_ADMIN',
    displayName: 'Security Admin',
    tier: 'ADMIN',
    description:
      'Security events, audit logs, session revocation, and security policy governance.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
  CUSTOMER_SUPPORT: {
    code: 'CUSTOMER_SUPPORT',
    displayName: 'Customer Support',
    tier: 'SUPPORT',
    description:
      'Handles customer support tickets using masked profile metadata only.',
    requiresMfa: true,
    canAccessCustomerFinancialData: false,
  },
};

export const ROLE_PERMISSION_MATRIX: Record<CorporateRoleCode, readonly PermissionCode[]> = {
  FOUNDER: [
    'executive:dashboard:read',
    'governance:reports:read',
    'governance:approvals:write',
    'corporate:employees:read',
    'corporate:roles:read',
    'finance:subscriptions:read',
    'ops:partners:read',
    'ops:notifications:metrics_read',
    'tech:system:health_read',
    'security:audit_logs:read',
    'security:events:read',
  ],
  CEO_MD: [
    'executive:dashboard:read',
    'governance:reports:read',
    'governance:approvals:write',
    'corporate:employees:read',
    'corporate:roles:read',
    'finance:subscriptions:read',
    'finance:refunds:approve',
    'ops:partners:read',
    'ops:notifications:metrics_read',
    'tech:system:health_read',
    'security:audit_logs:read',
  ],
  CHAIRMAN: [
    'executive:dashboard:read',
    'governance:reports:read',
    'corporate:roles:read',
    'finance:subscriptions:read',
    'security:audit_logs:read',
    'security:events:read',
  ],
  SUPER_ADMIN: [
    'executive:dashboard:read',
    'corporate:employees:read',
    'corporate:employees:manage',
    'corporate:roles:read',
    'corporate:roles:manage',
    'customers:profile:read_masked',
    'customers:accounts:status_read',
    'customers:suspend',
    'ops:banks:manage',
    'ops:partners:read',
    'ops:partners:manage',
    'ops:notifications:metrics_read',
    'tech:system:health_read',
    'tech:settings:read',
    'security:audit_logs:read',
    'support:tickets:read',
  ],
  OPERATIONS_ADMIN: [
    'customers:accounts:status_read',
    'ops:banks:manage',
    'ops:partners:read',
    'ops:partners:manage',
    'ops:notifications:metrics_read',
    'support:tickets:read',
    'support:tickets:respond',
  ],
  FINANCE_ADMIN: [
    'finance:subscriptions:read',
    'finance:payments:read',
    'finance:refunds:initiate',
    'finance:plans:manage',
    'governance:reports:read',
  ],
  TECHNICAL_ADMIN: [
    'tech:system:health_read',
    'tech:settings:read',
    'tech:settings:manage',
    'tech:webhooks:read_redacted',
    'ops:notifications:metrics_read',
    'ops:partners:read',
  ],
  SECURITY_ADMIN: [
    'security:audit_logs:read',
    'security:events:read',
    'security:sessions:revoke',
    'security:policies:manage',
    'corporate:employees:read',
    'customers:suspend',
    'tech:system:health_read',
  ],
  CUSTOMER_SUPPORT: [
    'customers:profile:read_masked',
    'support:tickets:read',
    'support:tickets:respond',
    'support:tickets:escalate',
  ],
};

export function hasPermission(
  roles: readonly CorporateRoleCode[],
  required: PermissionCode,
): boolean {
  return roles.some((role) => ROLE_PERMISSION_MATRIX[role]?.includes(required) ?? false);
}

export function getEffectivePermissions(roles: readonly CorporateRoleCode[]): PermissionCode[] {
  const set = new Set<PermissionCode>();
  for (const role of roles) {
    for (const perm of ROLE_PERMISSION_MATRIX[role] ?? []) {
      set.add(perm);
    }
  }
  return Array.from(set);
}
