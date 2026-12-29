import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotels } from '../entities/hotels.entity';

@Injectable()
export class HotelsRepository {
  constructor(
    @InjectRepository(Hotels)
    private readonly hotelsRepository: Repository<Hotels>,
  ) {}

  create(hotel: Partial<Hotels>) {
    return this.hotelsRepository.create(hotel);
  }

  async save(hotel: Partial<Hotels>) {
    return await this.hotelsRepository.save(hotel);
  }

  remove(hotel: Hotels) {
    return this.hotelsRepository.remove(hotel);
  }

  async findAllByTrip(tripId: number, tripDestinationId?: string) {
    const query = this.hotelsRepository
      .createQueryBuilder('hotel')
      .innerJoinAndSelect('hotel.tripDestination', 'tripDestination')
      .where('hotel.tripId = :tripId', { tripId });

    if (tripDestinationId) {
      query.andWhere('hotel.tripDestinationId = :tripDestinationId', {
        tripDestinationId,
      });
    }

    return await query
      .orderBy('hotel.checkInDate', 'ASC')
      .addOrderBy('hotel.checkInTime', 'ASC')
      .getMany();
  }

  async findByIdAndTrip(id: string, tripId: number) {
    return await this.hotelsRepository
      .createQueryBuilder('hotel')
      .innerJoinAndSelect('hotel.tripDestination', 'tripDestination')
      .where('hotel.id = :id', { id })
      .andWhere('hotel.tripId = :tripId', { tripId })
      .getOne();
  }
}
