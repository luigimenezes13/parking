import { inject, injectable } from 'inversify';

import { type AppService } from '@app/shared/app-service.ts';
import { TYPES } from '@app/dto/types.ts';
import { LicensePlateVO } from '@domain/parking/value-objects/license-plate-vo.ts';
import { SpotCodeVO } from '@domain/parking/value-objects/spot-code-vo.ts';
import { type DomainEventPublisher } from '@domain/shared/events/domain-event-publisher.ts';
import { type ParkingSpotRepository } from '@domain/parking/repositories/parking-spot-repository.ts';
import { type ParkingLotResolver } from '@app/services/parking-lot-resolver.ts';
import { type VehicleParker } from '@app/services/parking/vehicle-parker.ts';
import { InvalidRecognitionPlateError } from '@app/exceptions/recognition/invalid-recognition-plate-error.ts';
import { ParkingSpotNotFoundError } from '@app/exceptions/recognition/parking-spot-not-found-error.ts';

export interface RegisterSpotOccupationInput {
  plate: string | null;
  spotCode: string;
  confidence: number;
  occupiedAt: Date;
}

export interface RegisterSpotOccupationOutput {
  sessionId: string;
  spotId: string;
  ignored?: boolean;
}

@injectable()
export class RegisterSpotOccupationAppService implements AppService<
  RegisterSpotOccupationInput,
  RegisterSpotOccupationOutput | null
> {
  private readonly spots: ParkingSpotRepository;
  private readonly parkingLots: ParkingLotResolver;
  private readonly parker: VehicleParker;
  private readonly publisher: DomainEventPublisher;

  constructor(
    @inject(TYPES.ParkingSpotRepository) spots: ParkingSpotRepository,
    @inject(TYPES.ParkingLotResolver) parkingLots: ParkingLotResolver,
    @inject(TYPES.VehicleParker) parker: VehicleParker,
    @inject(TYPES.DomainEventPublisher) publisher: DomainEventPublisher,
  ) {
    this.spots = spots;
    this.parkingLots = parkingLots;
    this.parker = parker;
    this.publisher = publisher;
  }

  async execute(input: RegisterSpotOccupationInput): Promise<RegisterSpotOccupationOutput | null> {
    if (input.plate === null) {
      throw new InvalidRecognitionPlateError('spot.occupied');
    }

    const licensePlate = LicensePlateVO.from(input.plate);
    const spotCode = SpotCodeVO.from(input.spotCode);
    const parkingLotId = this.parkingLots.resolveDefault();

    const spot = await this.spots.findByCode(parkingLotId, spotCode);
    if (!spot) {
      throw new ParkingSpotNotFoundError(parkingLotId.value(), input.spotCode);
    }

    if (spot.isUnderMaintenance()) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          message: 'recognition.spot-occupied-ignored',
          reason: 'spot-under-maintenance',
          spotCode: input.spotCode,
          spotId: spot.id().value(),
        }),
      );
      return null;
    }

    const session = await this.parker.park({ spot, licensePlate, occupiedAt: input.occupiedAt });
    await this.publisher.publish(session.pullDomainEvents());

    return {
      sessionId: session.id().value(),
      spotId: spot.id().value(),
    };
  }
}
