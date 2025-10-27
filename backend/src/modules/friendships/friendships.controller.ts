import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  Patch,
} from '@nestjs/common';
import { FriendshipsService } from './friendships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SendFriendRequestDto } from '@/dtos/friendship.dto';

@Controller('friendships')
@UseGuards(JwtAuthGuard)
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) {}

  @Post('request')
  async sendFriendRequest(@Body() dto: SendFriendRequestDto, @Request() req) {
    return await this.friendshipsService.sendFriendRequest(req.user.id, dto.addresseeId);
  }

  @Patch(':id/accept')
  async acceptFriendRequest(@Param('id') id: string, @Request() req) {
    return await this.friendshipsService.acceptFriendRequest(id, req.user.id);
  }

  @Delete(':id/reject')
  async rejectFriendRequest(@Param('id') id: string, @Request() req) {
    await this.friendshipsService.rejectFriendRequest(id, req.user.id);
    return { message: 'Friend request rejected' };
  }

  @Delete(':id')
  async removeFriend(@Param('id') id: string, @Request() req) {
    await this.friendshipsService.removeFriend(id, req.user.id);
    return { message: 'Friend removed successfully' };
  }

  @Post('block/:userId')
  async blockUser(@Param('userId') userId: string, @Request() req) {
    return await this.friendshipsService.blockUser(req.user.id, userId);
  }

  @Delete('block/:userId')
  async unblockUser(@Param('userId') userId: string, @Request() req) {
    await this.friendshipsService.unblockUser(req.user.id, userId);
    return { message: 'User unblocked successfully' };
  }

  @Get('friends')
  async getFriends(@Request() req) {
    return await this.friendshipsService.getFriends(req.user.id);
  }

  @Get('requests/pending')
  async getPendingRequests(@Request() req) {
    return await this.friendshipsService.getPendingRequests(req.user.id);
  }

  @Get('requests/sent')
  async getSentRequests(@Request() req) {
    return await this.friendshipsService.getSentRequests(req.user.id);
  }

  @Get('blocked')
  async getBlockedUsers(@Request() req) {
    return await this.friendshipsService.getBlockedUsers(req.user.id);
  }

  @Get('check/:userId')
  async checkFriendship(@Param('userId') userId: string, @Request() req) {
    const areFriends = await this.friendshipsService.areFriends(req.user.id, userId);
    return { areFriends };
  }
}
