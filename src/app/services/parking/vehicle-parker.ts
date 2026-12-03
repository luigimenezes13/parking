import { inject, injectable } from 'inversify';

import { TYPES } from '@app/dto/types.ts';
import { type UniqueIdentifier } from '@domain/shared/value-objects/unique-identifier.ts';
import { type LicensePlateVO } from '@domain/parking/value-objects/license-plate-vo.ts';
import { type DomainEventPublisher } from '@domain/shared/events/domain-event-publisher.ts';
import { ParkingSession } from '@domain/parking/aggregates/parking-session/parking-session.ts';
import { type ParkingSpot } from '@domain/parking/entities/parking-spot.ts';
import { Vehicle } from '@domain/parking/entities/vehicle.ts';
import { type ParkingSessionRepository } from '@domain/parking/repositories/parking-session-repository.ts';
import { type VehicleRepository } from '@domain/parking/repositories/vehicle-repository.ts';

export interface VehicleParking {
  spot: ParkingSpot;
  licensePlate: LicensePlateVO;
  occupiedAt: Date;
}

/**
 * Binds a plate to a spot the way the camera does: the active session of the plate wins,
 * then the oldest session still waiting for a plate, and only then a brand-new session.
 * Nothing is persisted when the spot assignment is refused, so a rejected attempt never
 * leaves an orphan session or an anonymous vehicle behind.
 *
 * @param parking spot, plate and the moment the spot was taken
 * @returns the saved session, with its domain events still pending for the caller to publish
 * @throws SessionAlreadyHasSpotError when the plate already holds another spot
 * @throws SpotNotFreeError when the spot is occupied, reserved or under maintenance
 */
@injectable()
export class VehicleParker {
  private readonly vehicles: VehicleRepository;
  private readonly sessions: ParkingSessionRepository;
  private readonly publisher: DomainEventPublisher;

  constructor(
    @inject(TYPES.VehicleRepository) vehicles: VehicleRepository,
    @inject(TYPES.ParkingSessionRepository) sessions: ParkingSessionRepository,
    @inject(TYPES.DomainEventPublisher) publisher: DomainEventPublisher,
  ) {
    this.vehicles = vehicles;
    this.sessions = sessions;
    this.publisher = publisher;
  }

  async park(parking: VehicleParking): Promise<ParkingSession> {
    const parkingLotId = parking.spot.parkingLotId();
    const vehicle = await this.resolveOrCreateVehicle(parking.licensePlate, parkingLotId);
    const session = await this.resolveSession(
      parking.licensePlate,
      vehicle,
      parkingLotId,
      parking.occupiedAt,
    );
    session.assignSpot({ spot: parking.spot, occupiedAt: parking.occupiedAt });

    await this.vehicles.save(vehicle);
    await this.publisher.publish(vehicle.pullDomainEvents());
    await this.sessions.save(session);

    return session;
  }

  private async resolveOrCreateVehicle(
    licensePlate: LicensePlateVO,
    parkingLotId: UniqueIdentifier,
  ): Promise<Vehicle> {
    const existing = await this.vehicles.findByLicensePlate(licensePlate);
    if (existing) {
      return existing;
    }

    return Vehicle.registerAnonymous({ parkingLotId, licensePlate });
  }

  private async resolveSession(
    licensePlate: LicensePlateVO,
    vehicle: Vehicle,
    parkingLotId: UniqueIdentifier,
    occupiedAt: Date,
  ): Promise<ParkingSession> {
    const byPlate = await this.sessions.findActiveByPlate(licensePlate);
    if (byPlate) {
      return byPlate;
    }

    const pending = await this.sessions.findOldestPendingVehicle(parkingLotId);
    if (pending) {
      pending.assignVehicle({ vehicle });
      return pending;
    }

    return ParkingSession.enter({ parkingLotId, vehicle, entryAt: occupiedAt });
  }
}
