import { createSession } from "@/lib/session";
import User from "@/model/User";
import { connectToDb } from "@/mongodb";
import axios from "axios";
import { compare } from "bcrypt";
import { Hono } from "hono";
import { handle } from "hono/vercel";

async function VerifyCaptcha(token: string): Promise<boolean> {

    const secretKey: string | undefined = process.env.RECAPTCHA_SECRET_KEY;
    if (!token) {
      throw new Error("Token not found");
    }
  
    try {
      const response = await axios.post(
        `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${token}`,
      );
  
      if (response.data.success) {
        return true
      } else {
        return false
      }
    } catch {
      throw new Error("Invalid token");
    }
}


// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.post("/auth/login", async (c) => {
    try {
        const body = await c.req.json();
        const {username, password, recaptchaToken} = body;
        // Verify reCAPTCHA token
        const recaptchaResponse = await VerifyCaptcha(recaptchaToken);
        if(!recaptchaResponse)
            return c.text("Invalid token!", 401);


        // Connect to your database
        await connectToDb();
        
        // Find the user based on the username
        const user = await User.findOne({ username: username });
        
        // Handle case when the user is not found
        if (!user || !user.password) {
            console.log("User does not exist");
            return c.text("User does not exist!", 404);
        }

        // Compare the provided password with the stored password
        const isPasswordValid = await compare(password, user.password);
        if (!isPasswordValid) {
            console.log("Invalid password");
            return c.text("Invalid password", 401);
        }

        // Return only necessary user information and create session
        await createSession(user._id, user.username, user.profileImage, user.chats);

        // Optionally, you can return some data like a success message or token
        return c.text("Login success!", 200)

    } catch (error) {
        console.error("Error during login:", error);
        return c.text("Login failed. Please try again later.", 401);
    }
})

export const POST = handle(app);