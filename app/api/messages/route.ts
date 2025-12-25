import { constructPayload } from "@/cryptography/processMessage";
import { getSession } from "@/lib/session";
import Chat from "@/model/Chat";
import Message from "@/model/Message";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import { socket } from "@/socket";
import { Hono } from "hono";
import { handle } from 'hono/vercel';

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.post('/messages', async (c) => {
    // Get the session
    const session = await getSession();

    if (!session || !session?.userId ) {
        return c.text("Unauthorized", 401 );
    }
    
    await connectToDb();

    const body = await c.req.json();
    const { fullPayload } = body;
    if (!fullPayload) {
        return c.text("Message or chat not found", 404);
    }

    // Find the current user
    const currentUser = await User.findById(session.userId);
    if (!currentUser) {
        return c.text("User not found", 404 );
    }
    // Convert the hex string back to a Buffer, then to a string.
    const jsonString = Buffer.from(fullPayload, "hex").toString();

    // Parse the JSON string to get the original object.
    const recoveredPayload = JSON.parse(jsonString);

    // console.log("jsonString: ", jsonString)
    if(!session?.chats || !session?.chats.includes(recoveredPayload.chatId))
        return c.text("Unauthorized", 401 );
    if(recoveredPayload?.timestamp < Date.now())
        return c.text("Message delay too long", 401 );

    const messageBuffer = Buffer.from(recoveredPayload?.encryptedMsg, "hex")
    const encryptedPayload = constructPayload(recoveredPayload.keyFingerprint, recoveredPayload.msgKey, messageBuffer);
    if(!encryptedPayload) {
        console.log("error while construct payload")
        socket.emit("error while construct payload");
        return;
    }
    
    // Create a new message with the required chat field
    const message = new Message({
        chat: recoveredPayload?.chatId, // Required field added here
        sender: currentUser._id, // Use user ID
        encryptedPayload: encryptedPayload.toString("hex"),
        seenBy: [currentUser._id], // Use user ID
        type:recoveredPayload?.type
    });

    await message.save();

    // Update the chat with the new message
    const updatedChat = await Chat.findByIdAndUpdate(
        recoveredPayload?.chatId,
        {
            $push: { messages: message._id }, // Push message ID
            $set: { lastMessage: message._id }, // Set to current time
        },
        { new: true }
    );

    if (!updatedChat) {
        return c.text("Chat not found", 404 );
    }

    return c.json({
        _id:message._id,
        type:recoveredPayload?.type,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt,
        seenBy: [currentUser._id]
    }, 200);
});
  

// Export the handler for Vercel (or Next.js)
export const POST = handle(app);