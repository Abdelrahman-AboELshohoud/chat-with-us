import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Room } from '@/entities/room.entity';
import { User } from '@/entities/user.entity';
import { Message } from '@/entities/message.entity';
import { Repository, In, Like } from 'typeorm';
import { MessageReaction } from '@/entities/message-reaction.entity';
import { MessageReadReceipt } from '@/entities/message-read-receipt.entity';
import {
  CreateMessageDto,
  UpdateMessageDto,
  MessageReactionDto,
  MessageReadReceiptDto,
  GetMessagesDto,
} from '@/dtos/message.dto';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(MessageReaction)
    private reactionsRepository: Repository<MessageReaction>,
    @InjectRepository(MessageReadReceipt)
    private receiptsRepository: Repository<MessageReadReceipt>,
    @InjectRepository(Room)
    private roomsRepository: Repository<Room>,
  ) {}

  async create(createMessageDto: CreateMessageDto, userId: string): Promise<Message> {
    const { roomId, content, type, fileUrl, fileName, fileSize } = createMessageDto;

    // Verify user is member of room
    const room = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.members', 'member')
      .where('room.id = :roomId', { roomId })
      .andWhere('member.id = :userId', { userId })
      .getOne();

    if (!room) {
      throw new ForbiddenException('You are not a member of this room');
    }

    const message = this.messagesRepository.create({
      content,
      type,
      senderId: userId,
      roomId,
      fileUrl,
      fileName,
      fileSize,
    });

    return await this.messagesRepository.save(message);
  }

  async findAll(roomId: string, query: GetMessagesDto, userId: string): Promise<Message[]> {
    const { page = 1, limit = 50, search } = query;

    // Verify user is member of room
    const room = await this.roomsRepository
      .createQueryBuilder('room')
      .innerJoin('room.members', 'member')
      .where('room.id = :roomId', { roomId })
      .andWhere('member.id = :userId', { userId })
      .getOne();

    if (!room) {
      throw new ForbiddenException('You are not a member of this room');
    }

    const queryBuilder = this.messagesRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.reactions', 'reactions')
      .leftJoinAndSelect('reactions.user', 'reactionUser')
      .leftJoinAndSelect('message.readReceipts', 'readReceipts')
      .leftJoinAndSelect('readReceipts.user', 'receiptUser')
      .where('message.roomId = :roomId', { roomId })
      .orderBy('message.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      queryBuilder.andWhere('message.content LIKE :search', { search: `%${search}%` });
    }

    return await queryBuilder.getMany();
  }

  async findOne(id: string, userId: string): Promise<Message> {
    const message = await this.messagesRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.room', 'room')
      .leftJoinAndSelect('room.members', 'members')
      .leftJoinAndSelect('message.reactions', 'reactions')
      .leftJoinAndSelect('message.readReceipts', 'readReceipts')
      .where('message.id = :id', { id })
      .getOne();

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check if user is member of room
    const isMember = message.room.members.some((member) => member.id === userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this room');
    }

    return message;
  }

  async update(id: string, updateMessageDto: UpdateMessageDto, userId: string): Promise<Message> {
    const message = await this.findOne(id, userId);

    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    message.content = updateMessageDto.content;
    message.isEdited = true;
    message.editedAt = new Date();

    return await this.messagesRepository.save(message);
  }

  async remove(id: string, userId: string): Promise<void> {
    const message = await this.findOne(id, userId);

    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    await this.messagesRepository.remove(message);
  }

  async addReaction(reactionDto: MessageReactionDto, userId: string): Promise<MessageReaction> {
    const { messageId, emoji } = reactionDto;

    // Verify message exists and user has access
    await this.findOne(messageId, userId);

    // Check if reaction already exists
    const existingReaction = await this.reactionsRepository.findOne({
      where: { messageId, userId, emoji },
    });

    if (existingReaction) {
      return existingReaction;
    }

    const reaction = this.reactionsRepository.create({
      messageId,
      userId,
      emoji,
    });

    return await this.reactionsRepository.save(reaction);
  }

  async removeReaction(messageId: string, emoji: string, userId: string): Promise<void> {
    const reaction = await this.reactionsRepository.findOne({
      where: { messageId, userId, emoji },
    });

    if (!reaction) {
      throw new NotFoundException('Reaction not found');
    }

    await this.reactionsRepository.remove(reaction);
  }

  async markAsRead(receiptDto: MessageReadReceiptDto, userId: string): Promise<MessageReadReceipt> {
    const { messageId } = receiptDto;

    // Verify message exists and user has access
    await this.findOne(messageId, userId);

    // Check if already read
    const existingReceipt = await this.receiptsRepository.findOne({
      where: { messageId, userId },
    });

    if (existingReceipt) {
      return existingReceipt;
    }

    const receipt = this.receiptsRepository.create({
      messageId,
      userId,
    });

    return await this.receiptsRepository.save(receipt);
  }
}
