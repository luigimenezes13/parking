import { beforeEach, describe, expect, it } from 'vitest';

import { LicensePlateVO } from '@domain/parking/value-objects/license-plate-vo.ts';
import { type ParkingSpot } from '@domain/parking/entities/parking-spot.ts';
import { makeParkingSpot } from '@domain/parking/__tests__/factories/parking-spot.factory.ts';
import { makeVehicle } from '@domain/parking/__tests__/factories/vehicle.factory.ts';
import { makeActiveSession } from '@domain/parking/__tests__/factories/parking-session.factory.ts';
import { SessionAlreadyHasSpotError } from '@domain/parking/errors/session-already-has-spot.ts';
import { SpotNotFreeError } from '@domain/parking/errors/spot-not-free.ts';
import { InvalidLicensePlateError } from '@domain/parking/errors/invalid-license-plate.ts';
import { InMemoryParkingSessionRepository } from '@app/tests/in-memory-repositories/in-memory-parking-session-repository.ts';
import { InMemoryParkingSpotRepository } from '@app/tests/in-memory-repositories/in-memory-parking-spot-repository.ts';
import { InMemoryVehicleRepository } from '@app/tests/in-memory-repositories/in-memory-vehicle-repository.ts';
import { InMemoryDomainEventPublisher } from '@app/tests/factories/in-memory-domain-event-publisher.ts';
import { StaticParkingLotResolver } from '@app/tests/factories/static-parking-lot-resolver.ts';
import { VehicleParker } from '@app/services/parking/vehicle-parker.ts';
import { RegisterSpotReleaseAppService } from '@app/services/parking/register-spot-release.app-service.ts';
import { FinishParkingSessionAppService } from '@app/services/parking/finish-parking-session.app-service.ts';
import { ForceOccupySpotUseCase } from '@app/usecases/parking-spot/force-occupy-spot-usecase.ts';
import { ForceOccupySpotRequest } from '@app/dto/inputs/parking-spot/force-occupy-spot-input.ts';
import { ParkingSpotNotFoundError } from '@app/exceptions/parking-spot/parking-spot-not-found-error.ts';

interface Setup {
  sessions: InMemoryParkingSessionRepository;
  spots: InMemoryParkingSpotRepository;
  vehicles: InMemoryVehicleRepository;
  publisher: InMemoryDomainEventPublisher;
  resolver: StaticParkingLotResolver;
  usecase: ForceOccupySpotUseCase;
  spot: ParkingSpot;
}

async function makeSetup(): Promise<Setup> {
  const sessions = new InMemoryParkingSessionRepository();
  const spots = new InMemoryParkingSpotRepository();
  const vehicles = new InMemoryVehicleRepository();
  const publisher = new InMemoryDomainEventPublisher();
  const resolver = new StaticParkingLotResolver();
  const parker = new VehicleParker(vehicles, sessions, publisher);
  const usecase = new ForceOccupySpotUseCase(spots, parker, publisher);
  const spot = makeParkingSpot({ parkingLotId: resolver.resolveDefault(), code: 'A' });
  await spots.save(spot);
  return { sessions, spots, vehicles, publisher, resolver, usecase, spot };
}

function occupy(setup: Setup, plate: string, spot: ParkingSpot = setup.spot) {
  return setup.usecase.execute(
    new ForceOccupySpotRequest({ parkingSpotId: spot.id().value(), plate }),
  );
}

describe('ForceOccupySpotUseCase', () => {
  let setup: Setup;

  beforeEach(async () => {
    setup = await makeSetup();
  });

  it('should open a session bound to the spot and publish the camera events plus the manual marker', async () => {
    const session = await occupy(setup, 'ABC1D23');

    expect(session.isActive()).toBe(true);
    expect(session.licensePlate()?.value()).toBe('ABC1D23');
    expect(session.spot()?.id().equals(setup.spot.id())).toBe(true);
    expect(setup.spot.isOccupied()).toBe(true);
    expect(await setup.vehicles.findByLicensePlate(LicensePlateVO.from('ABC1D23'))).not.toBeNull();
    expect(setup.publisher.published.map((event) => event.eventName)).toEqual([
      'parking.vehicle.registered',
      'parking.session.vehicle-entered',
      'parking.session.started',
      'parking.session.spot-occupied',
      'parking.manual.force-occupy-performed',
    ]);
  });

  it('should carry session, spot, vehicle and plate in the manual marker payload', async () => {
    const session = await occupy(setup, 'ABC1D23');

    const marker = setup.publisher.published.find(
      (event) => event.eventName === 'parking.manual.force-occupy-performed',
    );
    expect(marker?.payload).toMatchObject({
      sessionId: session.id().value(),
      parkingLotId: setup.spot.parkingLotId().value(),
      spotId: setup.spot.id().value(),
      vehicleId: session.vehicle()?.id().value(),
      licensePlate: 'ABC1D23',
    });
  });

  it('should reuse the active session of the plate when it has no spot yet', async () => {
    const parkingLotId = setup.resolver.resolveDefault();
    const vehicle = makeVehicle({ parkingLotId, licensePlate: 'ABC1D23' });
    vehicle.pullDomainEvents();
    await setup.vehicles.save(vehicle);
    const existing = makeActiveSession({ parkingLotId, vehicle });
    await setup.sessions.save(existing);

    const session = await occupy(setup, 'ABC1D23');

    expect(session.id().equals(existing.id())).toBe(true);
    expect(await setup.sessions.findActiveByLot(parkingLotId)).toHaveLength(1);
    expect(setup.publisher.published.map((event) => event.eventName)).toEqual([
      'parking.session.spot-occupied',
      'parking.manual.force-occupy-performed',
    ]);
  });

  it('should take over the oldest session waiting for a plate when the plate has no session', async () => {
    const parkingLotId = setup.resolver.resolveDefault();
    const oldest = makeActiveSession({
      parkingLotId,
      vehicle: null,
      entryAt: new Date('2026-04-30T09:00:00Z'),
    });
    const newest = makeActiveSession({
      parkingLotId,
      vehicle: null,
      entryAt: new Date('2026-04-30T09:30:00Z'),
    });
    await setup.sessions.save(oldest);
    await setup.sessions.save(newest);

    const session = await occupy(setup, 'ABC1D23');

    expect(session.id().equals(oldest.id())).toBe(true);
    expect(session.licensePlate()?.value()).toBe('ABC1D23');
    expect(await setup.sessions.findActiveByLot(parkingLotId)).toHaveLength(2);
  });

  it('should reject with SessionAlreadyHasSpotError when the plate already holds another spot', async () => {
    const parkingLotId = setup.resolver.resolveDefault();
    const otherSpot = makeParkingSpot({ parkingLotId, code: 'B', column: 2 });
    await setup.spots.save(otherSpot);
    await occupy(setup, 'ABC1D23', otherSpot);

    await expect(occupy(setup, 'ABC1D23')).rejects.toBeInstanceOf(SessionAlreadyHasSpotError);
    expect(setup.spot.isFree()).toBe(true);
    expect(otherSpot.isOccupied()).toBe(true);
  });

  it('should reject with SpotNotFreeError when the spot is already occupied', async () => {
    await occupy(setup, 'ABC1D23');

    await expect(occupy(setup, 'XYZ9K88')).rejects.toBeInstanceOf(SpotNotFreeError);
    expect(await setup.vehicles.findByLicensePlate(LicensePlateVO.from('XYZ9K88'))).toBeNull();
  });

  it('should reject with SpotNotFreeError when the spot is under maintenance', async () => {
    setup.spot.enterMaintenance();

    await expect(occupy(setup, 'ABC1D23')).rejects.toBeInstanceOf(SpotNotFreeError);
  });

  it('should throw ParkingSpotNotFoundError when the spot does not exist', async () => {
    await expect(
      setup.usecase.execute(
        new ForceOccupySpotRequest({
          parkingSpotId: '00000000-0000-4000-8000-000000000000',
          plate: 'ABC1D23',
        }),
      ),
    ).rejects.toBeInstanceOf(ParkingSpotNotFoundError);
  });

  it('should throw ParkingSpotNotFoundError when the spot is deactivated', async () => {
    setup.spot.deactivate(new Date());

    await expect(occupy(setup, 'ABC1D23')).rejects.toBeInstanceOf(ParkingSpotNotFoundError);
  });

  it('should throw InvalidLicensePlateError when the plate has a valid length but an invalid format', async () => {
    await expect(occupy(setup, 'AAAAAAA')).rejects.toBeInstanceOf(InvalidLicensePlateError);
  });

  it('should let later camera release and exit events close the manually opened session', async () => {
    const session = await occupy(setup, 'ABC1D23');
    const release = new RegisterSpotReleaseAppService(
      setup.spots,
      setup.sessions,
      setup.resolver,
      setup.publisher,
    );
    const finish = new FinishParkingSessionAppService(
      setup.sessions,
      setup.resolver,
      setup.publisher,
    );

    await release.execute({ plate: 'ABC1D23', spotCode: 'A', releasedAt: new Date() });
    await finish.execute({ plate: 'ABC1D23', exitAt: new Date() });

    const stored = await setup.sessions.findById(session.id());
    expect(stored?.isActive()).toBe(false);
    expect(setup.spot.isFree()).toBe(true);
  });
});
