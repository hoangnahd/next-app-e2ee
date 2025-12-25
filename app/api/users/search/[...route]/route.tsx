import { getSession } from "@/lib/session";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import { Hono } from "hono";
import { handle } from "hono/vercel";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.get("/users/search/:query", async (c) => {
  try {
    // Get the current session and verify the user
    const session = await getSession();
    const currentUserId = session?.userId;
    if (!currentUserId) {
      return c.text("Unauthorized", 401);
    }
    await connectToDb();
    const query = c.req.param("query");

    // Validate query input
    if (!query || typeof query !== "string") {
      return c.text("Invalid query parameter", 400);
    }

    // Query the database and select only specific fields.
    // Exclude the current user by filtering out documents where _id equals currentUserId.
    const contacts =
      query === "!@"
        ? [] // Return an empty array for "!@" query
        : await User.find(
            {
              _id: { $ne: currentUserId },
              $or: [{ username: { $regex: query, $options: "i" } }],
            },
            { _id: 1, username: 1, profileImage: 1 }
          );

    return c.json(contacts, 200);
  } catch (error) {
    console.error("Error searching contacts:", error);
    return c.text("Failed to search contacts", 500);
  }
});

// Export the handler for Vercel (or Next.js)
export const GET = handle(app);