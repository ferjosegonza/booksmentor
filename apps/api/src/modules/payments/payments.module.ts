import { Module } from "@nestjs/common";
import { PaymentsService } from "./payments.service.js";
import { PaymentsController } from "./payments.controller.js";
import { AuthModule } from "../auth/auth.module.js";
import { RolesGuard } from "../../common/auth/roles.guard.js";

@Module({
  imports: [AuthModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, RolesGuard],
  exports: [PaymentsService],
})
export class PaymentsModule {}
