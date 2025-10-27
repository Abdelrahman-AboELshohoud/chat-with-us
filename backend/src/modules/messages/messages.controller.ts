import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import {
  CreateMessageDto,
  UpdateMessageDto,
  MessageReactionDto,
  MessageReadReceiptDto,
  GetMessagesDto,
} from '@/dtos/message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  async create(@Body() createMessageDto: CreateMessageDto, @Request() req) {
    return await this.messagesService.create(createMessageDto, req.user.id);
  }

  @Get('room/:roomId')
  async findAll(@Param('roomId') roomId: string, @Query() query: GetMessagesDto, @Request() req) {
    return await this.messagesService.findAll(roomId, query, req.user.id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    return await this.messagesService.findOne(id, req.user.id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateMessageDto: UpdateMessageDto,
    @Request() req,
  ) {
    return await this.messagesService.update(id, updateMessageDto, req.user.id);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req) {
    await this.messagesService.remove(id, req.user.id);
    return { message: 'Message deleted successfully' };
  }

  @Post('reactions')
  async addReaction(@Body() reactionDto: MessageReactionDto, @Request() req) {
    return await this.messagesService.addReaction(reactionDto, req.user.id);
  }

  @Delete(':messageId/reactions/:emoji')
  async removeReaction(
    @Param('messageId') messageId: string,
    @Param('emoji') emoji: string,
    @Request() req,
  ) {
    await this.messagesService.removeReaction(messageId, emoji, req.user.id);
    return { message: 'Reaction removed successfully' };
  }

  @Post('read-receipts')
  async markAsRead(@Body() receiptDto: MessageReadReceiptDto, @Request() req) {
    return await this.messagesService.markAsRead(receiptDto, req.user.id);
  }
}
