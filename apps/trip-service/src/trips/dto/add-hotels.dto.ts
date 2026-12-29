import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsLatitude,
  IsLongitude,
  IsNumber,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class AddHotelsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  address!: string;

  @IsNumber()
  @IsLatitude()
  latitude!: number;

  @IsNumber()
  @IsLongitude()
  longitude!: number;

  @IsUUID()
  tripDestinationId!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkInDate!: string;

  @Matches(/^\d{2}:\d{2}$/)
  checkInTime!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkOutDate!: string;

  @Matches(/^\d{2}:\d{2}$/)
  checkOutTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @IsOptional()
  @IsString()
  amount?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}
