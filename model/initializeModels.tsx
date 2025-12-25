import mongoose from "mongoose";

export const initializeModels = async () => {
  if (!mongoose.models.Message) {
    await import("@/model/Message");
  }
  if (!mongoose.models.Chat) {
    await import("@/model/Chat");
  }
};
