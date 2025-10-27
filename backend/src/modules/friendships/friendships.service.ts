import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Or } from 'typeorm';
import { Friendship, FriendshipStatus } from '@/entities/friendship.entity';
import { User } from '@/entities/user.entity';

@Injectable()
export class FriendshipsService {
  constructor(
    @InjectRepository(Friendship)
    private friendshipsRepository: Repository<Friendship>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship> {
    if (requesterId === addresseeId) {
      throw new BadRequestException('Cannot send friend request to yourself');
    }

    const addressee = await this.usersRepository.findOne({ where: { id: addresseeId } });
    if (!addressee) {
      throw new NotFoundException('User not found');
    }

    const existingFriendship = await this.friendshipsRepository.findOne({
      where: [
        { requesterId, addresseeId },
        { requesterId: addresseeId, addresseeId: requesterId },
      ],
    });

    if (existingFriendship) {
      if (existingFriendship.status === FriendshipStatus.BLOCKED) {
        throw new BadRequestException('Cannot send friend request to blocked user');
      }
      if (existingFriendship.status === FriendshipStatus.ACCEPTED) {
        throw new ConflictException('Already friends');
      }
      if (existingFriendship.status === FriendshipStatus.PENDING) {
        throw new ConflictException('Friend request already sent');
      }
    }

    const friendship = this.friendshipsRepository.create({
      requesterId,
      addresseeId,
      status: FriendshipStatus.PENDING,
    });

    return await this.friendshipsRepository.save(friendship);
  }

  async acceptFriendRequest(friendshipId: string, userId: string): Promise<Friendship> {
    const friendship = await this.friendshipsRepository.findOne({
      where: { id: friendshipId },
      relations: ['requester', 'addressee'],
    });

    if (!friendship) {
      throw new NotFoundException('Friend request not found');
    }

    if (friendship.addresseeId !== userId) {
      throw new BadRequestException('You can only accept friend requests sent to you');
    }

    if (friendship.status !== FriendshipStatus.PENDING) {
      throw new BadRequestException('Friend request is not pending');
    }

    friendship.status = FriendshipStatus.ACCEPTED;
    friendship.acceptedAt = new Date();

    return await this.friendshipsRepository.save(friendship);
  }

  async rejectFriendRequest(friendshipId: string, userId: string): Promise<void> {
    const friendship = await this.friendshipsRepository.findOne({
      where: { id: friendshipId },
    });

    if (!friendship) {
      throw new NotFoundException('Friend request not found');
    }

    if (friendship.addresseeId !== userId) {
      throw new BadRequestException('You can only reject friend requests sent to you');
    }

    await this.friendshipsRepository.remove(friendship);
  }

  async removeFriend(friendshipId: string, userId: string): Promise<void> {
    const friendship = await this.friendshipsRepository.findOne({
      where: { id: friendshipId },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship not found');
    }

    if (friendship.requesterId !== userId && friendship.addresseeId !== userId) {
      throw new BadRequestException('You are not part of this friendship');
    }

    await this.friendshipsRepository.remove(friendship);
  }

  async blockUser(userId: string, blockedUserId: string): Promise<Friendship> {
    if (userId === blockedUserId) {
      throw new BadRequestException('Cannot block yourself');
    }

    const existingFriendship = await this.friendshipsRepository.findOne({
      where: [
        { requesterId: userId, addresseeId: blockedUserId },
        { requesterId: blockedUserId, addresseeId: userId },
      ],
    });

    if (existingFriendship) {
      await this.friendshipsRepository.remove(existingFriendship);
    }

    const blocked = this.friendshipsRepository.create({
      requesterId: userId,
      addresseeId: blockedUserId,
      status: FriendshipStatus.BLOCKED,
    });

    return await this.friendshipsRepository.save(blocked);
  }

  async unblockUser(userId: string, blockedUserId: string): Promise<void> {
    const friendship = await this.friendshipsRepository.findOne({
      where: {
        requesterId: userId,
        addresseeId: blockedUserId,
        status: FriendshipStatus.BLOCKED,
      },
    });

    if (!friendship) {
      throw new NotFoundException('Blocked user not found');
    }

    await this.friendshipsRepository.remove(friendship);
  }

  async getFriends(userId: string): Promise<User[]> {
    const friendships = await this.friendshipsRepository.find({
      where: [
        { requesterId: userId, status: FriendshipStatus.ACCEPTED },
        { addresseeId: userId, status: FriendshipStatus.ACCEPTED },
      ],
      relations: ['requester', 'addressee'],
    });

    return friendships.map((f) => (f.requesterId === userId ? f.addressee : f.requester));
  }

  async getPendingRequests(userId: string): Promise<Friendship[]> {
    return await this.friendshipsRepository.find({
      where: { addresseeId: userId, status: FriendshipStatus.PENDING },
      relations: ['requester'],
    });
  }

  async getSentRequests(userId: string): Promise<Friendship[]> {
    return await this.friendshipsRepository.find({
      where: { requesterId: userId, status: FriendshipStatus.PENDING },
      relations: ['addressee'],
    });
  }

  async getBlockedUsers(userId: string): Promise<User[]> {
    const blocked = await this.friendshipsRepository.find({
      where: { requesterId: userId, status: FriendshipStatus.BLOCKED },
      relations: ['addressee'],
    });

    return blocked.map((b) => b.addressee);
  }

  async areFriends(userId1: string, userId2: string): Promise<boolean> {
    const friendship = await this.friendshipsRepository.findOne({
      where: [
        { requesterId: userId1, addresseeId: userId2, status: FriendshipStatus.ACCEPTED },
        { requesterId: userId2, addresseeId: userId1, status: FriendshipStatus.ACCEPTED },
      ],
    });

    return !!friendship;
  }
}
