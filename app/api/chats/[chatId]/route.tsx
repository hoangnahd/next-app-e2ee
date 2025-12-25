import { connectToDb } from "@/mongodb";
import Chat from "@/model/Chat";
import { getSession } from "@/lib/session";
import { Hono } from "hono";
import { handle } from "hono/vercel";
import { IChat, IUser } from "@/lib/definitions";
import Message from "@/model/Message";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.get("/chats/:chatId", async (c) => {
    try {
        // Get current user ID from the session (cookie or headers)
        const session = await getSession();
        const currentUserId = session?.userId;

        if (!currentUserId) {
            return c.text("Unauthorized", 401 );
        }

        await connectToDb();
        const chatId  = await c.req.param("chatId");
        // Validate query input
        if (!chatId || typeof chatId !== "string") {
            return c.text("Invalid chatId parameter", 400 );
        }
        // Find the chat by chatId
        const chat = (await Chat.findById<IChat>(chatId)
            .populate({
                path: "members",
                model: "User",
                select: "username profileImage lastActivate publicKey", // Include only specific fields
            })
            .populate({
                path: "messages",
                model: "Message",
                select: "sender seenBy type encryptedPayload createdAt updatedAt", // Include only required fields
            })
            .select("-lastMessage") // Exclude the lastMessage field
            .lean()); // Convert Mongoose document to plain JavaScript object
            
        if (!chat) {
            return c.text("Chat not found", 404 );
        }
        if (!chat.members.some((member: IUser) => member._id.toString() === currentUserId)) {
            console.log("Access denied. User is not a member of this chat.")
            return c.text("Access denied. User is not a member of this chat.", 403 );
        }
        // Filter members to exclude the current user
        chat.members = chat.members.filter(
            (member: IUser) => member._id.toString() !== currentUserId
        );

        return c.json({chat}, 200 );

    } catch (error) {
        console.log(error);
        return c.text("Failed to fetch chat details", 400 );
    }
})

export const GET = handle(app);
// POST: Mark the last message as seen by the current user
app.post("chats/:chatId", async (c) => {
    try {
        // Get current user ID from the session (cookie or headers)
        const session = await getSession();
        const currentUserId = session?.userId;

        await connectToDb();
        const chatId = await c.req.param("chatId");

        // Validate query input
        if (!chatId || typeof chatId !== "string") {
            return c.text("Invalid chatId parameter", 400);
        }

        // Find the chat by chatId
        const chat = await Chat.findById(chatId);

        if (!chat) {
            return c.text("Chat not found", 404);
        }

        if (!chat.members.some((member: IUser) => member._id.toString() === currentUserId)) {
            console.log("Access denied. User is not a member of this chat.");
            return c.text("Access denied. User is not a member of this chat.", 403);
        }

        // Get the last message from the chat
        const lastMessageId = chat.lastMessage;

        if (!lastMessageId) {
            return c.text("No last message found", 404);
        }

        // Update only the last message to mark it as seen
        await Message.updateOne(
            { _id: lastMessageId },
            { $addToSet: { seenBy: currentUserId } }
        );

        return c.json(lastMessageId, 200 );
    } catch (error) {
        console.log(error);
        return c.text("Failed to update seen messages", 400 );
    }
});
export const POST = handle(app);