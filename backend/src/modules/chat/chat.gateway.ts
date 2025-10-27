import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { WsJwtGuard } from './guards/ws-jwt.guard';
import { MessagesService } from '../messages/messages.service';
import { RoomsService } from '../rooms/rooms.service';
import { UsersService } from '../users/users.service';
import { CreateMessageDto, UpdateMessageDto } from '@/dtos/message.dto';

@WebSocketGateway({
  cors: {
    origin: 'http://localhost:3000',
    credentials: true,
  },
})
@UseGuards(WsJwtGuard)
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private activeConnections = new Map<string, Socket>();

  private typingUsers = new Map<string, Set<string>>();

  constructor(
    private messagesService: MessagesService,
    private roomsService: RoomsService,
    private usersService: UsersService,
  ) {}
  async handleConnection(client: Socket, ...args: any[]) {
    try {
      const userId = client.data.user?.sub;

      if (!userId) {
        client.disconnect();
        return;
      }

      this.activeConnections.set(userId, client);

      const rooms = await this.roomsService.findAll(userId);

      rooms.forEach((room) => {
        client.join('room:' + room.id);
      });

      this.server.emit('user:connected', { userId });
      console.log('user connected', userId);
    } catch (error) {
      console.log(error, 'error in handleConnection');
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    try {
      const userId = client.data.user?.sub;
      if (!userId) {
        return;
      }
      this.activeConnections.delete(userId);
      await this.usersService.updateOnlineStatus(userId, false);

      this.typingUsers.forEach((users, roomId) => {
        if (users.has(userId)) {
          users.delete(userId);
          this.server.to(`room:${roomId}`).emit('user:stopped_typing', { userId, roomId });
        }
      });

      this.server.emit('user:disconnected', { userId });
    } catch (error) {
      console.log(error, 'error in handleDisconnect');
    }
  }

  // sending message
  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: CreateMessageDto,
  ) {
    try {
      const userId = client.data.user?.sub;

      const message = await this.messagesService.create(data, userId);

      const fullMessage = await this.messagesService.findOne(message.id, userId);

      this.server.to(`room:${data.roomId}`).emit('message:new', fullMessage);

      return { success: true, message: fullMessage };
    } catch (error) {
      console.log(error, 'error in handleSendMessage');
      return { success: false, error: error.message };
    }
  }

  // editing a message
  @SubscribeMessage('message:edit')
  async handleEditMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; content: string; roomId: string },
  ) {
    try {
      const userId = client.data.user?.sub;

      const message = await this.messagesService.update(data.messageId, { content: data.content }, userId);

      this.server.to(`room:${data.roomId}`).emit('message:edited', message);

      return { success: true, message };
    } catch (error) {
      console.log(error, 'error in handleEditMessage');
      return { success: false, error: error.message };
    }
  }
  
  // deleting a message
  @SubscribeMessage('message:delete')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; roomId: string },
  ) {
    try {
      const userId = client.data.user?.sub;

      await this.messagesService.remove(data.messageId, userId);

      this.server.to(`room:${data.roomId}`).emit('message:deleted', {
        messageId: data.messageId,
        roomId: data.roomId,
      });

      return { success: true };
    } catch (error) {
      console.log(error, 'error in handleDeleteMessage');
      return { success: false, error: error.message };
    }
  }

  // reacting to a message
  @SubscribeMessage('message:react')
  async handleReactMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; emoji: string; roomId: string },
  ) {
    try {
      const userId = client.data.user?.sub;

      const reaction = await this.messagesService.addReaction(
        { messageId: data.messageId, emoji: data.emoji },
        userId,
      );

      this.server.to(`room:${data.roomId}`).emit('message:reaction:added', {
        messageId: data.messageId,
        reaction,
      });

      return { success: true, reaction };
    } catch (error) {
      console.log(error, 'error in handleReactMessage');
      return { success: false, error: error.message };
    }
  }

  // unreacting to a message
  @SubscribeMessage('message:unreact')
  async handleUnreactMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; emoji: string; roomId: string },
  ) {
    try {
      const userId = client.data.user?.sub;

      await this.messagesService.removeReaction(data.messageId, data.emoji, userId);

      this.server.to(`room:${data.roomId}`).emit('message:reaction:removed', {
        messageId: data.messageId,
        emoji: data.emoji,
        userId,
      });

      return { success: true };
    } catch (error) {
      console.log(error, 'error in handleUnreactMessage');
      return { success: false, error: error.message };
    }
  }
  // marking message as read
  @SubscribeMessage('message:read')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; roomId: string },
  ) {
    try {
      const userId = client.data.user?.sub;

      const receipt = await this.messagesService.markAsRead({ messageId: data.messageId }, userId);

      this.server.to(`room:${data.roomId}`).emit('message:read:receipt', {
        messageId: data.messageId,
        userId,
        readAt: new Date(),
      });

      return { success: true, receipt };
    } catch (error) {
      console.log(error, 'error in handleMarkAsRead');
      return { success: false, error: error.message };
    }
  }

  // typing
  @SubscribeMessage('typing:start')
  handleTypingStart(@ConnectedSocket() client: Socket, @MessageBody() data: { roomId: string }) {
    try {
      const userId = client.data.user?.sub;
      if (!userId) {
        return;
      }
      if (!this.typingUsers.has(userId)) {
        this.typingUsers.set(userId, new Set([userId]));
      }

      this.typingUsers.get(userId)?.add(userId);

      client.to(`room:${data.roomId}`).emit('typing:start', { userId, roomId: data.roomId });
    } catch (error) {
      console.log(error, 'error in handleTypingStart');
      return { success: false, error: error.message };
    }
  }

  // stop typing
  @SubscribeMessage('typing:stop')
  handleTypingStop(@ConnectedSocket() client: Socket, @MessageBody() data: { roomId: string }) {
    try {
      const userId = client.data.user.sub;

      if (this.typingUsers.has(data.roomId)) {
        this.typingUsers.get(data.roomId).delete(userId);
      }

      client.to(`room:${data.roomId}`).emit('typing:stop', {
        userId,
        roomId: data.roomId,
      });

      return { success: true };
    } catch (error) {
      console.error('Typing stop error:', error);
      return { success: false, error: error.message };
    }
  }

  // joining a room
  @SubscribeMessage('room:join')
  async handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { roomId: string }) {
    try {
      const userId = client.data.user.sub;
      await this.roomsService.findOne(data.roomId, userId);

      client.join('room:' + data.roomId);

      client.to('room:' + data.roomId).emit('room:user:joined', { userId, roomId: data.roomId });

      return { success: true };
    } catch (error) {
      console.log(error, 'error in handleJoinRoom');
      return { success: false, error: error.message };
    }
  }

  // leaving a room
  @SubscribeMessage('room:leave')
  handleLeaveRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { roomId: string }) {
    try {
      const userId = client.data.user.sub;

      client.leave(`room:${data.roomId}`);

      client.to(`room:${data.roomId}`).emit('room:user:left', {
        roomId: data.roomId,
        userId,
      });

      return { success: true };
    } catch (error) {
      console.error('Leave room error:', error);
      return { success: false, error: error.message };
    }
  }

  //getting online users
  @SubscribeMessage('user:getOnline')
  handleGetOnlineUsers(@ConnectedSocket() client: Socket) {
    try {
      const userId = client.data.user.sub;
      const onlineUsers = this.activeConnections.keys();
      return { success: true, onlineUsers };
    } catch (error) {
      console.log(error, 'error in handleGetOnlineUsers');
      return { success: false, error: error.message };
    }
  }
}
