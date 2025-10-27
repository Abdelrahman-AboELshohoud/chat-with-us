import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { Message } from '@/entities/message.entity';
import { MessageReaction } from '@/entities/message-reaction.entity';
import { MessageReadReceipt } from '@/entities/message-read-receipt.entity';
import { Room } from '@/entities/room.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Message, MessageReaction, MessageReadReceipt, Room])],
  controllers: [MessagesController],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
