import {
  Controller,
  UseGuards,
  Post,
  Body,
  Patch,
  Delete,
  Get,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from 'apps/auth-service/src/auth/auth.guard';
import { CurrentUser } from 'apps/auth-service/src/decorator/current-user.decorator';
import { AddHotelsDto } from '../dto/add-hotels.dto';
import { UpdateHotelsDto } from '../dto/update-hotels.dto';
import { HotelsService } from '../services/hotels.service';

@UseGuards(AuthGuard)
@Controller('trips/:tripId/hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Post()
  create(
    @Param('tripId', ParseIntPipe) tripId: number,
    @Body() dto: AddHotelsDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.hotelsService.addHotel(tripId, user.id, dto);
  }

  @Get()
  findAll(
    @Param('tripId', ParseIntPipe) tripId: number,
    @CurrentUser() user: { id: number },
    @Query('tripDestinationId', new ParseUUIDPipe({ optional: true }))
    tripDestinationId?: string,
  ) {
    return this.hotelsService.getAllHotels(tripId, user.id, tripDestinationId);
  }

  @Get(':id')
  findOne(
    @Param('tripId', ParseIntPipe) tripId: number,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: number },
  ) {
    return this.hotelsService.getHotelById(id, user.id, tripId);
  }

  @Patch(':id')
  update(
    @Param('tripId', ParseIntPipe) tripId: number,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHotelsDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.hotelsService.updateHotel(id, user.id, dto, tripId);
  }

  @Delete(':id')
  remove(
    @Param('tripId', ParseIntPipe) tripId: number,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: number },
  ) {
    return this.hotelsService.deleteHotel(id, user.id, tripId);
  }
}
