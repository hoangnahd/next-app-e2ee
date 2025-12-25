"use server"
import next from "next";
import { createServer } from "node:http";
import { Server } from "socket.io";
import 'dotenv/config';
import { jwtVerify } from "jose";
import cookie from "cookie";
import { constructPayload } from "./cryptography/processMessage.ts";

const dev = process.env.DEV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = 3000;

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();
const secretKey = process.env.SESSION_SECRET;
const encodedKey = new TextEncoder().encode(secretKey);

app.prepare().then(() => {
    const httpServer = createServer(handler);
    const io = new Server(httpServer, {
        cors: {
            origin: "*", // Allow all origins (change this in production)
            methods: ["GET", "POST"],
        },
    });

    // Middleware to verify authentication using the cookie.
    io.use(async (socket, next) => {
        const cookies = cookie.parse(socket.request.headers.cookie || "");
        const token = cookies.session;
        if (!token) {
            return next(new Error("Not authenticated: token missing"));
        }

        try {
            const { payload } = await jwtVerify(token, encodedKey);
            // Store user info in socket.data for later use.
            socket.data.userId = payload.userId;
            socket.data.username = payload.username;
            socket.data.chats = payload.chats; // Array of chatId's the user is allowed to join.
            next();
        } catch (err) {
            console.error("Authentication error:", err);
            next(new Error("Authentication error: invalid token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        // Automatically join all rooms listed in socket.data.chats.
        if (socket.data.chats && Array.isArray(socket.data.chats)) {
            socket.data.chats.forEach((room:string) => {
                socket.join(room);
                console.log(`Socket ${socket.id} automatically joined room ${room}`);
            });
        }

        // Listen for "update user" events.
        socket.on("update user", (user) => {
            // Verify that the request comes from the authenticated user
            // and that the user object contains a valid lastActivate.
            if (!user || !socket.data.userId || socket.data.userId != user._id || !user.lastActivate) {
                socket.emit("error", "Access denied.");
                return;
            }
            // For every chatId the user is in, broadcast the update to all others.
            if (socket.data.chats && Array.isArray(socket.data.chats)) {
                socket.data.chats.forEach((room:string) => {
                    socket.to(room).emit("update", user);
                });
            }
        });
        socket.on("update seen by", (msgId, chatId) => {
             // Verify that the request comes from the authenticated user
            // and that the user object contains a valid lastActivate.
            if (!msgId) {
                console.log("Missing message id");
                socket.emit("error", "Missing message id.");
                return;
            }
            // For every chatId the user is in, broadcast the update to all others.
            if (
                !chatId ||
                !socket.data.chats ||
                !socket.data.chats.includes(chatId) ||
                !socket.data.userId
            ) {
                socket.emit("error", "Unauthorized room for sending message.");
                return;
            }
            console.log("message update seenBy", {msgId, userId: socket.data.userId})
            socket.to(chatId).emit("message update seenBy", {msgId, userId: socket.data.userId})
        })
        // // (Optional) You can still support manual joining if needed.
        // socket.on("join-room", (room) => {
        //     if (!socket.data.chats || !socket.data.chats.includes(room)) {
        //         socket.emit("error", "You are not allowed to join this room.");
        //         return;
        //     }
        //     socket.join(room);
        //     console.log(`Socket ${socket.id} joined room ${room}`);
        // });

        // Handle 'send-message' event using the payload object.
        socket.on("send-message", (fullPayload:string) => {
            // Convert the hex string back to a Buffer, then to a string.
            const jsonString = Buffer.from(fullPayload, "hex").toString();

            // Parse the JSON string to get the original object.
            const recoveredPayload = JSON.parse(jsonString);
            const {authKeyId, chatId, msgKey, sender, encryptedMessage, ...res} = recoveredPayload
            if (
                !chatId ||
                !socket.data.chats ||
                !socket.data.chats.includes(chatId) ||
                !socket.data.userId
            ) {
                socket.emit("error", "Unauthorized room for sending message.");
                return;
            }

            const messageBuffer = Buffer.from(recoveredPayload?.encryptedMessage, "hex")
            const encryptedPayload = constructPayload(authKeyId, msgKey, messageBuffer);
            if(!encryptedPayload) {
                console.log("error while construct payload")
                socket.emit("error while construct payload");
                return;
            }
            const messagePayload = {
                encryptedPayload: encryptedPayload.toString("hex"),
                sender: socket.data.userId,
                ...res
            }
            // Emit the message to all clients in the specified room except the sender.
            socket.to(chatId).emit("receive-message", messagePayload);
        });
    });

    httpServer.listen(port, () => {
        console.log(`> Ready on http://${hostname}:${port}`);
    });
});
