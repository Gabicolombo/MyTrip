import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from 'typeorm';
import { Trips } from './trips.entity';

@Entity('hotels')
export class Hotels {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  address!: string;

  @ManyToOne(() => Trips, (trips) => trips.hotels, {
    onDelete: 'CASCADE',
  })
  trip!: Trips;

  @Column()
  tripId!: number;

  @Column({ type: 'time' })
  checkInTime!: string;

  @Column({ type: 'time' })
  checkOutTime!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  reference?: string;

  @Column({ type: 'numeric', nullable: true })
  amount?: string;

  @Column({ type: 'varchar', length: 3, nullable: true })
  currency?: string;
}
