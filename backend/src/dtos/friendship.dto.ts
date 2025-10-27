import { IsUUID, IsEnum, IsOptional } from 'class-validator';
import { FriendshipStatus } from '@/entities/friendship.entity';

export class SendFriendRequestDto {
  @IsUUID('4')
  addresseeId: string;
}

export class UpdateFriendRequestDto {
  @IsEnum(FriendshipStatus)
  status: FriendshipStatus;
}

export class GetFriendsDto {
  @IsOptional()
  @IsEnum(FriendshipStatus)
  status?: FriendshipStatus;
}
