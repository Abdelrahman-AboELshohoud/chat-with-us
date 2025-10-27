import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { User } from '@/entities/user.entity';
import { Room } from '@/entities/room.entity';
import { Message } from '@/entities/message.entity';
import { MessageReaction } from '@/entities/message-reaction.entity';
import { MessageReadReceipt } from '@/entities/message-read-receipt.entity';
import { Friendship } from '@/entities/friendship.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        entities: [User, Room, Message, MessageReaction, MessageReadReceipt, Friendship],
        synchronize: true,
        logging: true,
        ssl: {
          rejectUnauthorized: false,
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
