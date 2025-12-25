// File: @/app/lib/definitions.ts

import type { JWTPayload } from "jose/dist/types/types";
import { useRouter } from "next/navigation";

export interface SessionType {
  exp: number; // Expiry time (UNIX timestamp)
  iat: number; // Issued at time (UNIX timestamp)
  userId: string; // User ID
  username: string; // Username
  profileImage?: string | null; // Optional profile image
};

// lib/definitions.ts

export interface SessionPayload extends JWTPayload {
  userId: string;
  username: string;
  profileImage: string;
  chats?: string[]; // Replace `any` with a more specific type if needed
}

export interface ContactProps {
  username: string;
  currentUserId: string;
  id: string;
  profileImage?: string;
  lastMessage?: IDecryptedMessage;
};


export interface UserKeys {
  p: string; // Assuming `process.env.P` is a string, but it might be undefined
  encryptedKey?: string;
  publicKey?: string;
}

// Define a minimal User interface based on the fields you select
export interface IUser {
  _id: string;
  username: string;
  profileImage?: string;
  lastActivate?: Date ; // optional if not always provided
  publicKey?: string;
}

// Define the Message interface including nested sender and seenBy details
export interface IMessage {
  _id: string;
  sender: string;
  seenBy: Array<string>;
  type: string;
  encryptedPayload: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDecryptedMessage {
  _id?: string;
  sender: string;
  seenBy?: Array<string>;
  createdAt?: Date;
  updatedAt: Date;
  text?:string;
  
}
// Define the Chat interface with members and messages arrays
export interface IChat {
  _id: string;
  members: IUser[];
  messages: IMessage[];
  // Add other chat fields if necessary
  lastMessage: IMessage;
  initiator: string
}

export interface UpdateData {
  lastActivate: number;
  publicKey?: string;
  encryptedPrivateKey?: string;
}

export interface ChatItemLazyDecryptProps {
  chat: IChat;
  currentUserId: string;
  router: ReturnType<typeof useRouter>
}


export interface PasscodeFormProps {
  accountId: string;
}


export interface UserActivityContextType {
  isActive: boolean;
}

export interface SessionContextType {
  session: SessionPayload | null;
  setSession: (session: SessionPayload | null) => void;
}