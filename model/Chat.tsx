import mongoose from "mongoose";

const ChatSchema = new mongoose.Schema(
  {
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    messages: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Message" }],
      default: [],
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    initiator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      require:true
    }
  },
  {
    timestamps: true, // Automatically creates `createdAt` and `updatedAt` fields
  },
  
);

// Avoid duplicate model registration
const Chat = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);

export default Chat;
