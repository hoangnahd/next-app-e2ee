"use server"
import User from "@/model/User";
import { connectToDb } from "@/mongodb"
import { hash } from "bcrypt";
import { Hono } from "hono";
import { handle } from "hono/vercel";

// export const runtime = 'nodejs'; // or 'nodejs' based on your target
const app = new Hono().basePath("/api");

app.post("/auth/register", async (c) => {
    try {
        await connectToDb();
        const body = await c.req.json();
        const {username, password, recaptchaToken} = body;
        // Verify reCAPTCHA token
        const recaptchaResponse = await fetch("https://www.google.com/recaptcha/api/siteverify", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
          });
  
        const recaptchaResult = await recaptchaResponse.json();

        if (!recaptchaResult.success) {
            throw new Error("reCAPTCHA verification failed.");
        }

        //Check params
        if(!username || !password) 
            throw new Error("Missing params");

        // Check if user is exist
        const existingUser = await User.findOne({username:username})
        if(existingUser) {
            return c.text("User already exsist!!", 400)
        }
        
        // Create a new user
        
        const passwordHash = await hash(password, 10)

        await User.create({
            username: username,
            password: passwordHash
        })

        return c.text("Register success!", 200)


    } catch(error) {
        console.log(error)
        return c.text("Failed to create new user!!", 500)
    }
})

export const POST = handle(app);
