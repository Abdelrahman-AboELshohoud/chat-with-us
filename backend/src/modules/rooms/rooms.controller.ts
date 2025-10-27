import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { CreateRoomDto, UpdateRoomDto, AddRoomMembersDto } from '@/dtos/room.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('rooms')
@UseGuards(JwtAuthGuard)
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  async create(@Body() createRoomDto: CreateRoomDto, @Request() req) {
    return await this.roomsService.create(createRoomDto, req.user.id);
  }

  @Get()
  async findAll(@Request() req) {
    return await this.roomsService.findAll(req.user.id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    return await this.roomsService.findOne(id, req.user.id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateRoomDto: UpdateRoomDto, @Request() req) {
    return await this.roomsService.update(id, updateRoomDto, req.user.id);
  }

  @Post(':id/members')
  async addMembers(
    @Param('id') id: string,
    @Body() addMembersDto: AddRoomMembersDto,
    @Request() req,
  ) {
    return await this.roomsService.addMembers(id, addMembersDto, req.user.id);
  }

  @Delete(':id/members/:memberId')
  async removeMember(@Param('id') id: string, @Param('memberId') memberId: string, @Request() req) {
    return await this.roomsService.removeMember(id, memberId, req.user.id);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req) {
    await this.roomsService.remove(id, req.user.id);
    return { message: 'Room deleted successfully' };
  }
}
