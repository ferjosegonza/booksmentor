import { Module } from "@nestjs/common";
import { AiService } from "./ai.service.js";
import { AiController } from "./ai.controller.js";
import { AuthModule } from "../auth/auth.module.js";
import { RolesGuard } from "../../common/auth/roles.guard.js";

@Module({
  imports: [AuthModule],
  controllers: [AiController],
  providers: [AiService, RolesGuard],
  exports: [AiService],
})
export class AiModule {}
