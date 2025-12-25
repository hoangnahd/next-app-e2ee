import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Chat",
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User",
    required: true
  },
  seenBy: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    default: []
  },
  // Instead of storing plaintext "text", we now store encrypted content and associated metadata
  encryptedPayload: {
    type: String, 
    default:""
  },
  type: {
    type:String,
    default:""
  }
}, {
  timestamps: true  // Automatically creates `createdAt` and `updatedAt`
});

const Message = mongoose.models.Message || mongoose.model("Message", MessageSchema);

export default Message;
