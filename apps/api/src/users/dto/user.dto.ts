import {
  AdminUserDetailSchema,
  AdminUserSchema,
  CheckInInput,
  EventCheckInAdminSchema,
  EventParticipantsSchema,
  GoogleLoginInput,
  MyEventStateSchema,
  PublicProfileSchema,
  RegisterInput,
  UpdateProfileInput,
  UserAuthResult,
  UserEventSchema,
  UserLoginInput,
  UserSchema,
} from '@eventloop/shared';
import { createZodDto } from 'nestjs-zod';

export class RegisterDto extends createZodDto(RegisterInput) {}
export class UserLoginDto extends createZodDto(UserLoginInput) {}
export class GoogleLoginDto extends createZodDto(GoogleLoginInput) {}
export class UserAuthResultDto extends createZodDto(UserAuthResult) {}
export class UserDto extends createZodDto(UserSchema) {}
export class UpdateProfileDto extends createZodDto(UpdateProfileInput) {}
export class UserEventDto extends createZodDto(UserEventSchema) {}
export class MyEventStateDto extends createZodDto(MyEventStateSchema) {}
export class CheckInDto extends createZodDto(CheckInInput) {}
export class EventParticipantsDto extends createZodDto(EventParticipantsSchema) {}
export class PublicProfileDto extends createZodDto(PublicProfileSchema) {}
export class AdminUserDto extends createZodDto(AdminUserSchema) {}
export class AdminUserDetailDto extends createZodDto(AdminUserDetailSchema) {}
export class EventCheckInAdminDto extends createZodDto(EventCheckInAdminSchema) {}
