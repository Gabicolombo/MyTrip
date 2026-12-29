import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { canEditTrip, canViewTrip } from '../common/check-user-permission';
import { AddHotelsDto } from '../dto/add-hotels.dto';
import { UpdateHotelsDto } from '../dto/update-hotels.dto';
import { Hotels } from '../entities/hotels.entity';
import { HotelsRepository } from '../repositories/hotels.repository';
import { TripsParticipantsRepository } from '../repositories/tripsParticipants.repository';
import { TripsDestinationsRepository } from '../repositories/tripsDestinations.repository';

type HotelStay = Pick<
  Hotels,
  | 'tripDestinationId'
  | 'checkInDate'
  | 'checkInTime'
  | 'checkOutDate'
  | 'checkOutTime'
>;

@Injectable()
export class HotelsService {
  constructor(
    private readonly hotelsRepository: HotelsRepository,
    private readonly tripsParticipantsRepository: TripsParticipantsRepository,
    private readonly tripsDestinationsRepository: TripsDestinationsRepository,
  ) {}

  // Postgres 'date' columns may come back as string or Date: compare as YYYY-MM-DD
  private toDateString(date: Date | string): string {
    return typeof date === 'string'
      ? date.slice(0, 10)
      : date.toISOString().slice(0, 10);
  }

  private async assertCanEdit(userId: number, tripId: number) {
    if (
      !(await canEditTrip(this.tripsParticipantsRepository, userId, tripId))
    ) {
      throw new ForbiddenException(
        'You do not have permission to edit this trip',
      );
    }
  }

  private async assertCanView(userId: number, tripId: number) {
    if (
      !(await canViewTrip(this.tripsParticipantsRepository, userId, tripId))
    ) {
      throw new ForbiddenException(
        'You do not have permission to view this trip',
      );
    }
  }

  private async validateStay(stay: HotelStay, tripId: number) {
    const [destination] =
      await this.tripsDestinationsRepository.findDestinationByTripId(tripId, [
        stay.tripDestinationId,
      ]);
    if (!destination) {
      throw new BadRequestException(
        'Destination must exist and belong to this trip',
      );
    }

    const checkIn = new Date(`${stay.checkInDate}T${stay.checkInTime}`);
    const checkOut = new Date(`${stay.checkOutDate}T${stay.checkOutTime}`);
    if (checkOut <= checkIn) {
      throw new BadRequestException('Check-out must be after check-in');
    }

    const destStart = this.toDateString(destination.startDate);
    const destEnd = this.toDateString(destination.endDate);
    if (stay.checkInDate < destStart || stay.checkOutDate > destEnd) {
      throw new BadRequestException(
        'Hotel stay must be within the destination start and end dates',
      );
    }
  }

  private async findOrFail(id: string, tripId: number) {
    const hotel = await this.hotelsRepository.findByIdAndTrip(id, tripId);
    if (!hotel) {
      throw new NotFoundException('Hotel not found');
    }
    return hotel;
  }

  async addHotel(tripId: number, userId: number, addHotelsDto: AddHotelsDto) {
    await this.assertCanEdit(userId, tripId);
    await this.validateStay(addHotelsDto, tripId);

    const hotel = this.hotelsRepository.create({ ...addHotelsDto, tripId });
    return this.hotelsRepository.save(hotel);
  }

  async getAllHotels(
    tripId: number,
    userId: number,
    tripDestinationId?: string,
  ) {
    await this.assertCanView(userId, tripId);
    return this.hotelsRepository.findAllByTrip(tripId, tripDestinationId);
  }

  async getHotelById(id: string, userId: number, tripId: number) {
    await this.assertCanView(userId, tripId);
    return this.findOrFail(id, tripId);
  }

  async updateHotel(
    id: string,
    userId: number,
    updateHotelsDto: UpdateHotelsDto,
    tripId: number,
  ) {
    await this.assertCanEdit(userId, tripId);
    const hotel = await this.findOrFail(id, tripId);

    const merged = { ...hotel, ...updateHotelsDto };
    await this.validateStay(
      {
        tripDestinationId: merged.tripDestinationId,
        checkInDate: this.toDateString(merged.checkInDate),
        checkInTime: merged.checkInTime,
        checkOutDate: this.toDateString(merged.checkOutDate),
        checkOutTime: merged.checkOutTime,
      },
      tripId,
    );

    Object.assign(hotel, updateHotelsDto);
    // The loaded relation would override a new tripDestinationId on save
    delete (hotel as Partial<Hotels>).tripDestination;
    return this.hotelsRepository.save(hotel);
  }

  async deleteHotel(id: string, userId: number, tripId: number) {
    await this.assertCanEdit(userId, tripId);
    const hotel = await this.findOrFail(id, tripId);
    return this.hotelsRepository.remove(hotel);
  }
}
