import { IsString, IsOptional, IsEnum, IsArray, IsUUID } from 'class-validator';
import { RoomType } from '@/entities/room.entity';

export class CreateRoomDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(RoomType)
  type: RoomType;

  @IsArray()
  @IsUUID('4', { each: true })
  memberIds: string[];
}

export class UpdateRoomDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}

export class AddRoomMembersDto {
  @IsArray()
  @IsUUID('4', { each: true })
  memberIds: string[];
}
