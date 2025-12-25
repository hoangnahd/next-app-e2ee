import { UpdateData } from "@/lib/definitions";
import { getSession } from "@/lib/session";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import { Hono } from "hono";
import { handle } from "hono/vercel";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.patch("/users/update", async (c) => {
    try {
      // Get the current session and verify the user
      const session = await getSession();
      const currentUserId = session?.userId;
      if (!currentUserId) {
        return c.text("Unauthorized", 401 );
      }

      await connectToDb();
      const currentUser = await User.findById(currentUserId);

      if (!currentUser) {
        return c.text("User not found!", 404 );
      }

      // Parse the request body
      const body = await c.req.json();
      const { publicKey, encryptedPrivateKey } = body;

      // Always update lastActivate by default
      const updateData: UpdateData = { lastActivate: Date.now() };

      // Optionally update publicKey if provided and not already set
      if (publicKey && (!currentUser.publicKey || currentUser.publicKey.trim() === "")) {
        updateData.publicKey = publicKey;
        console.log("Public key changed")
      }

      // Optionally update encryptedPrivateKey if provided and not already set
      if (encryptedPrivateKey && (!currentUser.encryptedPrivateKey || currentUser.encryptedPrivateKey.trim() === "")) {
        updateData.encryptedPrivateKey = encryptedPrivateKey;
        console.log("Private key changed")
      }

      // Update the user document with the new data
      const updatedUser = await User.findByIdAndUpdate(
        currentUserId,
        updateData,
        { new: true } // Return the updated document
      );

      if (!updatedUser) {
        return c.text("User not found!", 404 );
      }
      console.log("User updated successfully");
      return c.json({
        _id: currentUserId, 
        lastActivate: Date.now()
      }, 200);
  } catch (error) {
    console.error("Error updating user's status:", error);
    return c.text("Failed to update user's status", 400 );
  }
})

// Export the handler for Vercel (or Next.js)
export const PATCH = handle(app);