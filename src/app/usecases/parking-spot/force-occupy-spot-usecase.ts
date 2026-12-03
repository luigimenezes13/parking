import { inject, injectable } from 'inversify';

import { type UseCase } from '@app/shared/use-case.ts';
import { TYPES } from '@app/dto/types.ts';
import { type ForceOccupySpotRequest } from '@app/dto/inputs/parking-spot/force-occupy-spot-input.ts';
import { type VehicleParker } from '@app/services/parking/vehicle-parker.ts';
import { ParkingSpotNotFoundError } from '@app/exceptions/parking-spot/parking-spot-not-found-error.ts';
import { UniqueIdentifier } from '@domain/shared/value-objects/unique-identifier.ts';
import { LicensePlateVO } from '@domain/parking/value-objects/license-plate-vo.ts';
import { type ParkingSession } from '@domain/parking/aggregates/parking-session/parking-session.ts';
import { type ParkingSpotRepository } from '@domain/parking/repositories/parking-spot-repository.ts';
import { type DomainEventPublisher } from '@domain/shared/events/domain-event-publisher.ts';
import { createManualForceOccupyPerformed } from '@domain/parking/events/manual-force-occupy-performed.ts';

@injectable()
export class ForceOccupySpotUseCase implements UseCase<ForceOccupySpotRequest, ParkingSession> {
  private readonly spots: ParkingSpotRepository;
  private readonly parker: VehicleParker;
  private readonly publisher: DomainEventPublisher;

  constructor(
    @inject(TYPES.ParkingSpotRepository) spots: ParkingSpotRepository,
    @inject(TYPES.VehicleParker) parker: VehicleParker,
    @inject(TYPES.DomainEventPublisher) publisher: DomainEventPublisher,
  ) {
    this.spots = spots;
    this.parker = parker;
    this.publisher = publisher;
  }

  async execute(input: ForceOccupySpotRequest): Promise<ParkingSession> {
    const { parkingSpotId, plate } = input.props;

    const spot = await this.spots.findById(UniqueIdentifier.fromExisting(parkingSpotId));
    if (!spot || spot.isDeactivated()) {
      throw new ParkingSpotNotFoundError(parkingSpotId);
    }

    const licensePlate = LicensePlateVO.from(plate);
    const performedAt = new Date();
    const session = await this.parker.park({ spot, licensePlate, occupiedAt: performedAt });

    const manualEvent = createManualForceOccupyPerformed({
      sessionId: session.id().value(),
      parkingLotId: session.parkingLotId().value(),
      spotId: spot.id().value(),
      vehicleId: session.vehicle()?.id().value() ?? null,
      licensePlate: licensePlate.value(),
      performedAt,
    });
    await this.publisher.publish([...session.pullDomainEvents(), manualEvent]);

    return session;
  }
}
