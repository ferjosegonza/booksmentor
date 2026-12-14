import { ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  canActivate(context: ExecutionContext) {
    if (process.env.ENABLE_GOOGLE_OAUTH !== 'true') {
      throw new ServiceUnavailableException('Google sign-in is disabled');
    }

    return super.canActivate(context);
  }
}
