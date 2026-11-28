import type {
  GoogleLoginInput,
  RegisterInput,
  UserAuthResult,
  UserLoginInput,
} from '@eventloop/shared';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashPassword, verifyPassword } from '../../admins/domain/password';
import { CLOCK, type Clock } from '../../common/clock';
import { APP_CONFIG, type AppConfig } from '../../config';
import { UnauthorizedError } from '../../errors';
import { verifyGoogleCredential } from '../domain/google-token';
import {
  GoogleDisabledError,
  UserEmailTakenError,
  UserInvalidCredentialsError,
} from '../errors/user.errors';
import { USERS_REPOSITORY, type UserRecord, type UsersRepository } from '../ports/users.repository';
import { toUser } from './user-mapper';

export const USER_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
/** Distinguishes user tokens from admin tokens (both signed with JWT_SECRET). */
export const USER_TOKEN_TYPE = 'user';
// Verified against when the account is unknown or Google-only, so failures cost the same time.
const DUMMY_HASH = hashPassword('dummy-password-for-timing');

@Injectable()
export class UserAuthService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: Pick<AppConfig, 'GOOGLE_CLIENT_ID'>,
    private readonly jwt: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<UserAuthResult> {
    const user = await this.users.create({
      email: input.email,
      passwordHash: await hashPassword(input.password),
      googleSub: null,
      firstName: input.firstName,
      lastName: input.lastName ?? '',
      photoUrl: null,
      locale: input.locale,
      marketingOptIn: input.marketingOptIn,
    });
    if (!user) throw new UserEmailTakenError();
    return this.issue(user);
  }

  async login({ email, password }: UserLoginInput): Promise<UserAuthResult> {
    const user = await this.users.findByEmail(email);
    const valid = await verifyPassword(password, user?.passwordHash ?? (await DUMMY_HASH));
    if (!user?.passwordHash || !valid) throw new UserInvalidCredentialsError();
    return this.issue(user);
  }

  /** Find by Google `sub`, else link the account with the same email, else create one. */
  async google({ credential }: GoogleLoginInput): Promise<UserAuthResult> {
    const clientId = this.config.GOOGLE_CLIENT_ID;
    if (!clientId) throw new GoogleDisabledError();
    const google = await verifyGoogleCredential(credential, clientId);

    let user = await this.users.findByGoogleSub(google.sub);
    if (!user) {
      const byEmail = await this.users.findByEmail(google.email);
      user = byEmail
        ? await this.users.update(byEmail.id, {
            googleSub: google.sub,
            photoUrl: byEmail.photoUrl ?? google.picture,
          })
        : await this.users.create({
            email: google.email,
            passwordHash: null,
            googleSub: google.sub,
            firstName: google.firstName,
            lastName: google.lastName,
            photoUrl: google.picture,
          });
    }
    if (!user) throw new UserEmailTakenError(); // lost a race with a concurrent sign-up
    return this.issue(user);
  }

  /** Resolves a user token to a still-existing user, or throws 401. Admin tokens are refused. */
  async authenticate(token: string): Promise<UserRecord> {
    let claims: { sub?: string; typ?: string };
    try {
      claims = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedError('Session is invalid or expired');
    }
    const user =
      claims.typ === USER_TOKEN_TYPE && claims.sub ? await this.users.findById(claims.sub) : null;
    if (!user) throw new UnauthorizedError('Session is invalid or expired');
    return user;
  }

  private async issue(user: UserRecord): Promise<UserAuthResult> {
    const token = await this.jwt.signAsync(
      { sub: user.id, typ: USER_TOKEN_TYPE },
      { expiresIn: USER_TOKEN_TTL_SECONDS },
    );
    return {
      token,
      expiresAt: new Date(this.clock.now().getTime() + USER_TOKEN_TTL_SECONDS * 1000).toISOString(),
      user: toUser(user),
    };
  }
}
