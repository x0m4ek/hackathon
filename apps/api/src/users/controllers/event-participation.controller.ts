import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../decorators/current-user';
import {
  CheckInDto,
  EventParticipantsDto,
  MyEventStateDto,
  DeviceCheckInDto,
  DeviceCheckInResultDto,
} from '../dto/user.dto';
import { UserGuard } from '../guards/user.guard';
import type { UserRecord } from '../ports/users.repository';
import { UsersService } from '../services/users.service';

@ApiTags('accounts')
@Controller('events/:slug')
export class EventParticipationController {
  constructor(private readonly users: UsersService) {}

  @Get('participants')
  @ApiOkResponse({ type: EventParticipantsDto, description: "Who's going, for the avatar stack" })
  participants(@Param('slug') slug: string): Promise<EventParticipantsDto> {
    return this.users.participants(slug);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @ApiOkResponse({ type: MyEventStateDto })
  state(@CurrentUser() user: UserRecord, @Param('slug') slug: string): Promise<MyEventStateDto> {
    return this.users.eventState(user.id, slug);
  }

  @Put('rsvp')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @ApiOkResponse({
    type: MyEventStateDto,
    description: '"I\'m going" (kept as attended if checked in)',
  })
  rsvp(@CurrentUser() user: UserRecord, @Param('slug') slug: string): Promise<MyEventStateDto> {
    return this.users.rsvp(user.id, slug);
  }

  @Delete('rsvp')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @ApiOkResponse({ type: MyEventStateDto, description: 'Undo "going"; attended stays' })
  cancelRsvp(
    @CurrentUser() user: UserRecord,
    @Param('slug') slug: string,
  ): Promise<MyEventStateDto> {
    return this.users.cancelRsvp(user.id, slug);
  }

  @Post('check-in')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @ApiOkResponse({
    type: MyEventStateDto,
    description: 'QR check-in; 400 CHECKIN_INVALID (wrong code) or CHECKIN_CLOSED (outside window)',
  })
  checkIn(
    @CurrentUser() user: UserRecord,
    @Param('slug') slug: string,
    @Body() body: CheckInDto,
  ): Promise<MyEventStateDto> {
    return this.users.checkIn(user.id, slug, body.code, body.attendeeToken);
  }

  @Post('check-in/device')
  @HttpCode(200)
  @ApiOkResponse({
    type: DeviceCheckInResultDto,
    description:
      'QR check-in without an account, once per device (anonymous attendee token). Same 400s as check-in; 401 for an unknown token',
  })
  async checkInDevice(
    @Param('slug') slug: string,
    @Body() body: DeviceCheckInDto,
  ): Promise<DeviceCheckInResultDto> {
    return { counted: await this.users.checkInDevice(slug, body.code, body.attendeeToken) };
  }
}
