import { type ActivityEvent } from '@domain/activity/entities/activity-event.ts';

export type ActivityListener = (event: ActivityEvent) => void;

export interface ActivityBroadcaster {
  subscribe(parkingLotId: string, listener: ActivityListener): () => void;
  publish(parkingLotId: string, event: ActivityEvent): void;
}
