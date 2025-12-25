import { getSession } from "@/lib/session";
import { handle } from "hono/vercel";
import { Hono } from "hono";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.get('/session', async (c) => {
  try {
    const session = await getSession()

    return c.json(session, 200 );
  } catch (error) {
    console.log(error);
    return c.text("Failed to search contacts", 500 );
  }
})

// Export the handler for Vercel (or Next.js)
export const GET = handle(app);