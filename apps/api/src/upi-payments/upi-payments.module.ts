import { Body, Controller, Get, Headers, Module, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  addBeneficiarySchema,
  createPaymentRequestSchema,
  generatePaymentQrSchema,
  initiateUpiPaymentSchema,
  verifyUpiPaymentSchema,
} from '@alert-tantra/shared';
import type { z } from 'zod';
import { ZodValidationPipe, okResponse } from '../common/http';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { PaymentsModule } from '../payments/payments.module';
import { UpiPaymentsService } from './upi-payments.service';

@ApiTags('Mobile UPI Payments')
@Controller('upi-payments')
export class UpiPaymentsController {
  constructor(private readonly service: UpiPaymentsService) {}

  @Get('status')
  getStatus() {
    return okResponse(this.service.getStatus());
  }

  @Post('initiate')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async initiate(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(initiateUpiPaymentSchema)) body: z.infer<typeof initiateUpiPaymentSchema>,
  ) {
    return okResponse(await this.service.initiateSendPayment(req.customer.sub, body));
  }

  @Post('verify')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async verify(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(verifyUpiPaymentSchema)) body: z.infer<typeof verifyUpiPaymentSchema>,
  ) {
    return okResponse(await this.service.verifyPayment(req.customer.sub, body));
  }

  @Post('requests')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async createRequest(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(createPaymentRequestSchema)) body: z.infer<typeof createPaymentRequestSchema>,
  ) {
    return okResponse(await this.service.createPaymentRequest(req.customer.sub, body));
  }

  @Get('requests')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async listRequests(@Req() req: { customer: CustomerPrincipal }) {
    return okResponse(await this.service.listRequests(req.customer.sub));
  }

  @Post('requests/:id/cancel')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async cancelRequest(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    return okResponse(await this.service.cancelPaymentRequest(req.customer.sub, id));
  }

  @Post('qr')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async generateQr(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(generatePaymentQrSchema)) body: z.infer<typeof generatePaymentQrSchema>,
  ) {
    return okResponse(await this.service.generateQrMetadata(req.customer.sub, body));
  }

  @Get('history')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async history(
    @Req() req: { customer: CustomerPrincipal },
    @Query('direction') direction?: 'SEND' | 'RECEIVE',
    @Query('status') status?: string,
  ) {
    return okResponse(await this.service.listHistory(req.customer.sub, { direction, status }));
  }

  @Post('beneficiaries')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async addBeneficiary(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(addBeneficiarySchema)) body: z.infer<typeof addBeneficiarySchema>,
  ) {
    return okResponse(await this.service.addBeneficiary(req.customer.sub, body));
  }

  @Post('webhook')
  async webhook(
    @Headers('x-webhook-signature') signature = '',
    @Body() body: { eventId: string; eventType: string },
  ) {
    return okResponse(await this.service.processWebhook(JSON.stringify(body), signature, body));
  }
}

@Module({
  imports: [PaymentsModule],
  controllers: [UpiPaymentsController],
  providers: [UpiPaymentsService],
  exports: [UpiPaymentsService],
})
export class UpiPaymentsModule {}
