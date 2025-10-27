export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Room {
  id: string;
  name?: string;
  description?: string;
  type: "direct" | "group" | "private";
  avatar?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  members: User[];
  messages?: Message[];
  lastMessage?: Message;
}

export enum MessageType {
  TEXT = "text",
  IMAGE = "image",
  FILE = "file",
  SYSTEM = "system",
}

export interface Message {
  id: string;
  content: string;
  type: MessageType;
  senderId: string;
  roomId: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  isEdited: boolean;
  editedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  sender: User;
  reactions: MessageReaction[];
  readReceipts: MessageReadReceipt[];
}

export interface MessageReaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: Date;
  user: User;
}

export interface MessageReadReceipt {
  id: string;
  messageId: string;
  userId: string;
  readAt: Date;
  user: User;
}

export interface Friendship {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: "pending" | "accepted" | "blocked";
  createdAt: Date;
  acceptedAt?: Date;
  requester?: User;
  addressee?: User;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  username: string;
  password: string;
}

export interface CreateRoomDto {
  name?: string;
  description?: string;
  type: "direct" | "group";
  memberIds: string[];
}

export interface CreateMessageDto {
  content: string;
  type: MessageType;
  roomId: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}
