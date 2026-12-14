import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, VerifyCallback } from "passport-google-oauth20";
import { ConfigService } from "@nestjs/config";
import { UnauthorizedException } from "@nestjs/common";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor(private configService: ConfigService) {
    super({
      clientID: configService.get<string>("GOOGLE_CLIENT_ID") || "disabled",
      clientSecret: configService.get<string>("GOOGLE_CLIENT_SECRET") || "disabled",
      callbackURL:
        configService.get<string>("GOOGLE_CALLBACK_URL") ||
        "http://localhost:3001/api/auth/google/callback",
      scope: ["email", "profile"],
      passReqToCallback: false,
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    if (this.configService.get<string>('ENABLE_GOOGLE_OAUTH') !== 'true') {
      throw new UnauthorizedException('Google sign-in is disabled');
    }
    const { id, emails, name } = profile;
    if (!emails?.[0]?.verified) {
      return done(null, false);
    }

    const user = {
      id,
      email: emails[0].value,
      name: name?.givenName + " " + name?.familyName,
    };
    done(null, user);
  }
}
