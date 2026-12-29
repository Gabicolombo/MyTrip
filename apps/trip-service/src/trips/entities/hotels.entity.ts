import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Trips } from './trips.entity';
import { TripDestination } from './trips-destinations.entity';

@Entity('hotels')
export class Hotels {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  address!: string;

  @Column({ type: 'float' })
  latitude!: number;

  @Column({ type: 'float' })
  longitude!: number;

  @ManyToOne(() => Trips, (trips) => trips.hotels, {
    onDelete: 'CASCADE',
  })
  trip!: Trips;

  @Column()
  tripId!: number;

  @ManyToOne(() => TripDestination, (destination) => destination.hotels, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'tripDestinationId' })
  tripDestination!: TripDestination;

  @Column({ type: 'uuid' })
  tripDestinationId!: string;

  @Column({ type: 'date' })
  checkInDate!: string;

  @Column({ type: 'time' })
  checkInTime!: string;

  @Column({ type: 'date' })
  checkOutDate!: string;

  @Column({ type: 'time' })
  checkOutTime!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  reference?: string;

  @Column({ type: 'numeric', nullable: true })
  amount?: string;

  @Column({ type: 'varchar', length: 3, nullable: true })
  currency?: string;
}
