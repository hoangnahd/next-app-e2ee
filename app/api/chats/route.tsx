import { getSession } from "@/lib/session";
import Chat from "@/model/Chat";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import { Hono } from "hono";
import { handle } from "hono/vercel";
import mongoose from "mongoose";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.post("/chats", async (c) => {
  try {
    // Get current user ID from the session (cookie or headers)
    const session = await getSession();
    const currentUserId = session?.userId;

    if (!currentUserId) {
        return c.text("Unauthorized", 401 );
    }

    await connectToDb();

    const body = await c.req.json();
    const { members } = body;

    // Validate members array
    if (!Array.isArray(members) || members.length !== 2) {
      throw new Error("Members must be an array of exactly two valid ObjectId strings.");
    }

    // Convert members to ObjectId
    const objectIdMembers = members.map((member: string) =>
      new mongoose.Types.ObjectId(member)
    );

    // Check if chat already exists
    const existingChat = await Chat.findOne({
      members: { $all: objectIdMembers, $size: 2 },
    });

    if (existingChat) {
      return c.text(existingChat?._id.toString(), 200 );
    }

    // Create a new chat document
    const newChat = new Chat({ members: objectIdMembers, initiator: currentUserId });
    await newChat.save();

    // Update each member's chat list
    await Promise.all(
      objectIdMembers.map((member: mongoose.Types.ObjectId) =>
        User.findByIdAndUpdate(
          member,
          { $addToSet: { chats: newChat._id } },
          { new: true }
        )
      )
    );

    return c.text(newChat?._id.toString(), 200 );
  } catch (error) {
    console.error(error);
    return c.text("Failed to create a chat", 500 );
  }
})

export const POST = handle(app);