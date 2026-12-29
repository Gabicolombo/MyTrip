import { PartialType } from '@nestjs/mapped-types';
import { IsLatitude, IsLongitude, IsNumber, ValidateIf } from 'class-validator';
import { AddHotelsDto } from './add-hotels.dto';

// A new address, or either coordinate, means a new location: require both coordinates
const changesLocation = (o: UpdateHotelsDto) =>
  o.address !== undefined ||
  o.latitude !== undefined ||
  o.longitude !== undefined;

export class UpdateHotelsDto extends PartialType(AddHotelsDto) {
  @ValidateIf(changesLocation)
  @IsNumber()
  @IsLatitude()
  latitude?: number;

  @ValidateIf(changesLocation)
  @IsNumber()
  @IsLongitude()
  longitude?: number;
}
