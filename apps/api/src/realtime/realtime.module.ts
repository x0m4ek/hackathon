import { Global, Module } from '@nestjs/common';
import { EventsGateway } from './gateways/events.gateway';
import { REALTIME_PUBLISHER } from './ports/realtime-publisher.port';

@Global()
@Module({
  providers: [EventsGateway, { provide: REALTIME_PUBLISHER, useExisting: EventsGateway }],
  exports: [REALTIME_PUBLISHER],
})
export class RealtimeModule {}
