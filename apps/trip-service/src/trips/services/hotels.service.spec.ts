import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HotelsService } from './hotels.service';
import { HotelsRepository } from '../repositories/hotels.repository';
import { TripsParticipantsRepository } from '../repositories/tripsParticipants.repository';
import { TripsDestinationsRepository } from '../repositories/tripsDestinations.repository';
import { AddHotelsDto } from '../dto/add-hotels.dto';

const TRIP_ID = 1;
const USER_ID = 10;
const HOTEL_ID = 'hotel-1';
const DEST_ID = '11111111-1111-1111-1111-111111111111';
const OTHER_DEST_ID = '22222222-2222-2222-2222-222222222222';

const validDto: AddHotelsDto = {
  name: 'Hotel Lisboa',
  address: 'Rua Augusta 1, Lisboa',
  latitude: 38.7103,
  longitude: -9.1372,
  tripDestinationId: DEST_ID,
  checkInDate: '2026-07-10',
  checkInTime: '15:00',
  checkOutDate: '2026-07-13',
  checkOutTime: '11:00',
  reference: 'ABC123',
  amount: '450.00',
  currency: 'EUR',
};

const destination = {
  id: DEST_ID,
  startDate: '2026-07-10',
  endDate: '2026-07-15',
};

const makeHotel = (overrides = {}) => ({
  id: HOTEL_ID,
  tripId: TRIP_ID,
  tripDestination: destination,
  ...validDto,
  ...overrides,
});

const mockHotelsRepository = {
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
  findAllByTrip: jest.fn(),
  findByIdAndTrip: jest.fn(),
};
const mockTripsParticipantsRepository = { findParticipant: jest.fn() };
const mockTripsDestinationsRepository = { findDestinationByTripId: jest.fn() };

const asRole = (role: string | null) =>
  mockTripsParticipantsRepository.findParticipant.mockResolvedValue(
    role ? { role } : null,
  );
const destinationFound = (dest: object = destination) =>
  mockTripsDestinationsRepository.findDestinationByTripId.mockResolvedValue([
    dest,
  ]);

describe('HotelsService', () => {
  let service: HotelsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockHotelsRepository.create.mockImplementation((h: object) => h);
    mockHotelsRepository.save.mockImplementation((h: object) =>
      Promise.resolve(h),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HotelsService,
        { provide: HotelsRepository, useValue: mockHotelsRepository },
        {
          provide: TripsParticipantsRepository,
          useValue: mockTripsParticipantsRepository,
        },
        {
          provide: TripsDestinationsRepository,
          useValue: mockTripsDestinationsRepository,
        },
      ],
    }).compile();

    service = module.get(HotelsService);
  });

  describe('addHotel', () => {
    it('creates a hotel linked to the trip and destination', async () => {
      asRole('EDITOR');
      destinationFound();

      const result = await service.addHotel(TRIP_ID, USER_ID, validDto);

      expect(
        mockTripsDestinationsRepository.findDestinationByTripId,
      ).toHaveBeenCalledWith(TRIP_ID, [DEST_ID]);
      expect(result).toEqual({ ...validDto, tripId: TRIP_ID });
    });

    it('rejects viewers', async () => {
      asRole('VIEWER');
      await expect(
        service.addHotel(TRIP_ID, USER_ID, validDto),
      ).rejects.toThrow(ForbiddenException);
      expect(mockHotelsRepository.save).not.toHaveBeenCalled();
    });

    it('rejects a destination that is not part of the trip', async () => {
      asRole('OWNER');
      mockTripsDestinationsRepository.findDestinationByTripId.mockResolvedValue(
        [],
      );
      await expect(
        service.addHotel(TRIP_ID, USER_ID, validDto),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects check-out before check-in', async () => {
      asRole('EDITOR');
      destinationFound();
      await expect(
        service.addHotel(TRIP_ID, USER_ID, {
          ...validDto,
          checkOutDate: '2026-07-10',
          checkOutTime: '10:00',
        }),
      ).rejects.toThrow('Check-out must be after check-in');
    });

    it('rejects a stay outside the destination dates', async () => {
      asRole('EDITOR');
      destinationFound();
      await expect(
        service.addHotel(TRIP_ID, USER_ID, {
          ...validDto,
          checkOutDate: '2026-07-16',
        }),
      ).rejects.toThrow('within the destination');
    });

    it('accepts destination dates returned as Date objects', async () => {
      asRole('EDITOR');
      destinationFound({
        id: DEST_ID,
        startDate: new Date('2026-07-10'),
        endDate: new Date('2026-07-15'),
      });
      await expect(
        service.addHotel(TRIP_ID, USER_ID, validDto),
      ).resolves.toBeDefined();
    });
  });

  describe('getAllHotels / getHotelById', () => {
    it('lists hotels for participants, filtered by destination', async () => {
      asRole('VIEWER');
      mockHotelsRepository.findAllByTrip.mockResolvedValue([makeHotel()]);

      const result = await service.getAllHotels(TRIP_ID, USER_ID, DEST_ID);

      expect(mockHotelsRepository.findAllByTrip).toHaveBeenCalledWith(
        TRIP_ID,
        DEST_ID,
      );
      expect(result).toHaveLength(1);
    });

    it('rejects non-participants', async () => {
      asRole(null);
      await expect(service.getAllHotels(TRIP_ID, USER_ID)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws NotFound for an unknown hotel', async () => {
      asRole('VIEWER');
      mockHotelsRepository.findByIdAndTrip.mockResolvedValue(null);
      await expect(
        service.getHotelById(HOTEL_ID, USER_ID, TRIP_ID),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateHotel', () => {
    it('applies a partial update validated against the merged stay', async () => {
      asRole('EDITOR');
      destinationFound();
      mockHotelsRepository.findByIdAndTrip.mockResolvedValue(makeHotel());

      const result = await service.updateHotel(
        HOTEL_ID,
        USER_ID,
        { checkOutDate: '2026-07-14' },
        TRIP_ID,
      );

      expect(result).toMatchObject({ checkOutDate: '2026-07-14' });
      expect(result).not.toHaveProperty('tripDestination');
    });

    it('rejects a partial update that breaks the date order', async () => {
      asRole('EDITOR');
      destinationFound();
      mockHotelsRepository.findByIdAndTrip.mockResolvedValue(makeHotel());

      await expect(
        service.updateHotel(
          HOTEL_ID,
          USER_ID,
          { checkInDate: '2026-07-14' },
          TRIP_ID,
        ),
      ).rejects.toThrow('Check-out must be after check-in');
    });

    it('validates a new destination against the trip', async () => {
      asRole('EDITOR');
      mockHotelsRepository.findByIdAndTrip.mockResolvedValue(makeHotel());
      mockTripsDestinationsRepository.findDestinationByTripId.mockResolvedValue(
        [],
      );

      await expect(
        service.updateHotel(
          HOTEL_ID,
          USER_ID,
          { tripDestinationId: OTHER_DEST_ID },
          TRIP_ID,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteHotel', () => {
    it('removes the hotel', async () => {
      asRole('OWNER');
      const hotel = makeHotel();
      mockHotelsRepository.findByIdAndTrip.mockResolvedValue(hotel);

      await service.deleteHotel(HOTEL_ID, USER_ID, TRIP_ID);

      expect(mockHotelsRepository.remove).toHaveBeenCalledWith(hotel);
    });

    it('rejects viewers', async () => {
      asRole('VIEWER');
      await expect(
        service.deleteHotel(HOTEL_ID, USER_ID, TRIP_ID),
      ).rejects.toThrow(ForbiddenException);
      expect(mockHotelsRepository.remove).not.toHaveBeenCalled();
    });
  });
});
