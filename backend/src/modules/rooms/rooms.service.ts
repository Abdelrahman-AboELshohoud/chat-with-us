import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Room, RoomType } from '@/entities/room.entity';
import { User } from '@/entities/user.entity';
import { CreateRoomDto, UpdateRoomDto, AddRoomMembersDto } from '@/dtos/room.dto';
import { Repository, In } from 'typeorm';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createRoomDto: CreateRoomDto, userId: string): Promise<Room> {
    const { name, description, type, memberIds } = createRoomDto;
    
    // Validate members exist
    const members = await this.userRepository.findBy({ id: In([...memberIds, userId]) });

    if (members.length !== memberIds.length + 1) {
      throw new BadRequestException('One or more members not found');
    }

    // For direct messages, check if room already exists
    if (type === RoomType.DIRECT) {
      if (memberIds.length !== 1) {
        throw new BadRequestException('Direct message must have exactly 2 members');
      }

      const existingRoom = await this.roomRepository
        .createQueryBuilder('room')
        .innerJoin('room.members', 'member')
        .where('room.type = :type', { type: RoomType.DIRECT })
        .andWhere('member.id IN (:...ids)', { ids: [userId, memberIds[0]] })
        .groupBy('room.id')
        .having('COUNT(DISTINCT member.id) = 2')
        .getOne();

      if (existingRoom) {
        return await this.findOne(existingRoom.id, userId);
      }
    }

    const room = this.roomRepository.create({
      name,
      description,
      type,
      createdBy: userId,
      members,
    });

    return await this.roomRepository.save(room);
  }

  async findAll(userId: string): Promise<Room[]> {
    return await this.roomRepository
      .createQueryBuilder('room')
      .innerJoin('room.members', 'member')
      .leftJoinAndSelect('room.members', 'allMembers')
      .leftJoinAndSelect('room.messages', 'message')
      .where('member.id = :userId', { userId })
      .orderBy('message.createdAt', 'DESC')
      .getMany();
  }

  async findOne(id: string, userId: string): Promise<Room> {
    const room = await this.roomRepository
      .createQueryBuilder('room')
      .leftJoinAndSelect('room.members', 'members')
      .leftJoinAndSelect('room.creator', 'creator')
      .where('room.id = :id', { id })
      .getOne();

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const isMember = room.members.some((member) => member.id === userId);

    if (!isMember) {
      throw new ForbiddenException('You are not a member of this room');
    }

    return room;
  }

  async update(id: string, updateRoomDto: UpdateRoomDto, userId: string): Promise<Room> {
    const room = await this.findOne(id, userId);

    if (room.type === RoomType.DIRECT) {
      throw new BadRequestException('Cannot update direct message rooms');
    }

    if (room.createdBy !== userId) {
      throw new ForbiddenException('Only the creator can update this room');
    }

    Object.assign(room, updateRoomDto);

    return await this.roomRepository.save(room);
  }

  async addMembers(id: string, addMembersDto: AddRoomMembersDto, userId: string): Promise<Room> {
    const room = await this.findOne(id, userId);

    if (room.type === RoomType.DIRECT) {
      throw new BadRequestException('Cannot add members to direct message rooms');
    }

    const newMembers = await this.userRepository.findBy({
      id: In(addMembersDto.memberIds),
    });

    if (newMembers.length !== addMembersDto.memberIds.length) {
      throw new BadRequestException('One or more members not found');
    }

    room.members = [...room.members, ...newMembers];

    return await this.roomRepository.save(room);
  }

  async removeMember(id: string, memberId: string, userId: string): Promise<Room> {
    const room = await this.findOne(id, userId);

    if (room.type === RoomType.DIRECT) {
      throw new BadRequestException('Cannot remove members from direct message rooms');
    }

    if (room.createdBy !== userId && memberId !== userId) {
      throw new ForbiddenException('Only the creator can remove members');
    }

    room.members = room.members.filter((member) => member.id !== memberId);

    return await this.roomRepository.save(room);
  }

  async remove(id: string, userId: string): Promise<void> {
    const room = await this.findOne(id, userId);

    if (room.createdBy !== userId) {
      throw new ForbiddenException('Only the creator can delete this room');
    }

    await this.roomRepository.remove(room);
  }
}
