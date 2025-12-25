import { SessionPayload, UserKeys } from "@/lib/definitions";
import { getSession } from "@/lib/session";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import { Hono } from "hono";
import { handle } from "hono/vercel";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.get("/auth/dh-config", async (c) => {
  try {
    // Get the current session and userId
    const session = await getSession() as SessionPayload;
    const currentUserId = session?.userId;
    if (!currentUserId) {
      return c.text("Unauthorized", 401 );
    }

    // Connect to the database and find the user by ID
    await connectToDb();

    const currentUser = await User.findById(currentUserId);
    if (!currentUser) {
      return c.text("User not found", 404 );
    }
    const encryptedPrivateKey = currentUser?.encryptedPrivateKey;
    const publicKey = currentUser?.publicKey;

    if ((!publicKey && encryptedPrivateKey) || (!encryptedPrivateKey && publicKey)) {
      return c.text("Integrity check failed: both publicKey and encryptedPrivateKey must be provided.", 401 );
    }
    
    
    // Return the environment variable p, the publicKey, and the encryptedKey.
    // Note: Here we return `encryptedKey` as an alias for `encryptedPrivateKey`.
    return c.json(
      {
        p: process.env.P,
        encryptedKey: currentUser?.encryptedPrivateKey || "",
        publicKey: currentUser?.publicKey || "",
      } as UserKeys, 200
    );
  } catch (error) {
    console.error("Failed to send dh:", error);
    return c.text("Failed to send dh: " + error, 500);
  }
})

export const GET = handle(app);