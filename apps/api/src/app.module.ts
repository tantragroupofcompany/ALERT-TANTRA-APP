import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule, EnvService } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { SecurityModule } from './security/security.module';
import { AuditModule } from './audit/audit.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { CustomerModule } from './customer/customer.module';
import { UsersModule } from './users/users.module';
import { BanksModule } from './banks/banks.module';
import { BankAccountsModule } from './bank-accounts/bank-accounts.module';
import { ConsentsModule } from './consents/consents.module';
import { BankingIntegrationsModule } from './integrations/banking-integrations.module';
import { EventIntegrationsModule } from './event-integrations/event-integrations.module';
import { TransactionsModule } from './transactions/transactions.module';
import { TransactionProcessingModule } from './transaction-processing/transaction-processing.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { PaymentsModule } from './payments/payments.module';
import { UpiPaymentsModule } from './upi-payments/upi-payments.module';
import { CorporateModule } from './corporate/corporate.module';
import { CorporateManagementModule } from './corporate/corporate-management.module';
import { SupportModule } from './support/support.module';
import { WebhooksModule } from './webhooks/webhooks.module';

@Module({
  imports: [
    AppConfigModule,
    JwtModule.register({ global: true }),
    ThrottlerModule.forRootAsync({
      inject: [EnvService],
      useFactory: (env: EnvService) => [
        {
          ttl: env.values.RATE_LIMIT_TTL_SECONDS * 1000,
          limit: env.values.RATE_LIMIT_MAX_REQUESTS,
        },
      ],
    }),
    PrismaModule,
    SecurityModule,
    AuditModule,
    HealthModule,
    AuthModule,
    CustomerModule,
    UsersModule,
    BanksModule,
    BankAccountsModule,
    ConsentsModule,
    BankingIntegrationsModule,
    EventIntegrationsModule,
    TransactionsModule,
    TransactionProcessingModule,
    NotificationsModule,
    SubscriptionsModule,
    PaymentsModule,
    UpiPaymentsModule,
    CorporateModule,
    CorporateManagementModule,
    SupportModule,
    WebhooksModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
