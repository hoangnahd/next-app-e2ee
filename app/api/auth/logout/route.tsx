import { deleteSession } from "@/lib/session";
import { Hono } from "hono";
import { handle } from "hono/vercel";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.post("/auth/logout", async (c) => {
  try {
    await deleteSession();

    return c.text("Success logout!", 200);
  } catch (error) {
    console.log(error);
    return c.text("Failed to search contacts", 500 );
  }
})

export const POST = handle(app);