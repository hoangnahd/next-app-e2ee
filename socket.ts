import { io } from "socket.io-client";

// Connect to the WebSocket server
export const socket = io("http://localhost:3000", {
  withCredentials: true,
  autoConnect: false, // Prevent auto-connecting before authentication
});
