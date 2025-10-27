import { IsString, IsOptional, IsEnum, IsUUID, MaxLength } from 'class-validator';
import { MessageType } from '@/entities/message.entity';

export class CreateMessageDto {
  @IsString()
  @MaxLength(5000)
  content: string;

  @IsEnum(MessageType)
  type: MessageType;

  @IsUUID('4')
  roomId: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;

  @IsOptional()
  @IsString()
  fileName?: string;

  @IsOptional()
  fileSize?: number;
}

export class UpdateMessageDto {
  @IsString()
  @MaxLength(5000)
  content: string;
}

export class MessageReactionDto {
  @IsUUID('4')
  messageId: string;

  @IsString()
  emoji: string;
}

export class MessageReadReceiptDto {
  @IsUUID('4')
  messageId: string;
}

export class GetMessagesDto {
  @IsOptional()
  page?: number = 1;

  @IsOptional()
  limit?: number = 50;

  @IsOptional()
  @IsString()
  search?: string;
}
