
import Chat from "@/model/Chat";
import { connectToDb } from "@/mongodb";
import { getSession } from "@/lib/session"; // Assume this retrieves the session from cookies or headers.

import { handle } from "hono/vercel";
import { Hono } from "hono";
import { IUser } from "@/lib/definitions";


// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.get("users", async (c) => {
  try {

    // Get current user ID from the session (cookie or headers)
    const session = await getSession();
    const currentUserId = session?.userId;
    if (!currentUserId) {
      return c.text("Unauthorized", 401 );
    }

    await connectToDb();

    // Fetch all chats where the current user is a member and lastMessage exists
    const chats = await Chat.find({
      members: currentUserId,
      lastMessage: { $ne: null },
    })
    .select("-messages")
    .populate({
      path: "lastMessage",
      model: "Message",
      select: "encryptedPayload type sender seenBy createdAt",
    })
    .populate({
      path: "members",
      model: "User",
      select: "username profileImage publicKey",
    })
    .lean();
    // Modify the chats to exclude the current user from the members array
    const result = chats.map((chat) => {
        const membersWithoutCurrentUser = chat.members.filter(
          (member: IUser) => member._id.toString() !== currentUserId
        );
        return {
            ...chat,
            members: membersWithoutCurrentUser, // Replace members with filtered array
        };
    });

    return c.json(result, 200);
  } catch (error) {
    console.error("Error fetching chats:", error);
    return c.text("Failed to fetch chats", 500 );
  }
})

// Export the handler for Vercel (or Next.js)
export const GET = handle(app);