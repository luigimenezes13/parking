import { type DomainEvent } from '@domain/shared/events/domain-event.ts';

export interface ManualForceOccupyPerformedPayload {
  sessionId: string;
  parkingLotId: string;
  spotId: string;
  vehicleId: string | null;
  licensePlate: string;
  performedAt: Date;
}

export interface ManualForceOccupyPerformed extends DomainEvent<ManualForceOccupyPerformedPayload> {
  readonly eventName: 'parking.manual.force-occupy-performed';
}

export function createManualForceOccupyPerformed(
  payload: ManualForceOccupyPerformedPayload,
): ManualForceOccupyPerformed {
  return Object.freeze({
    eventName: 'parking.manual.force-occupy-performed',
    occurredOn: new Date(),
    payload: Object.freeze({
      sessionId: payload.sessionId,
      parkingLotId: payload.parkingLotId,
      spotId: payload.spotId,
      vehicleId: payload.vehicleId,
      licensePlate: payload.licensePlate,
      performedAt: new Date(payload.performedAt.getTime()),
    }),
  });
}
