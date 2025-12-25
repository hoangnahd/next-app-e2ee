import { NextRequest, NextResponse } from "next/server";
import { getSession } from "./lib/session";

// Specify protected and public routes
const publicRoutes = ['/', '/signup']; // Include login/signup in public routes

export default async function middleware(req: NextRequest) {
    const path = req.nextUrl.pathname;
    const isProtectedRoute = path.startsWith('/messages');
    const isPublicRoute = publicRoutes.includes(path);

    // If there's no cookie, redirect to login page
    if (isProtectedRoute) {
        console.log("Protected route accessed:", path);
    
        try {
            await getSession();
        } catch (error) {
            console.error("Invalid session");
            return NextResponse.redirect(new URL('/', req.nextUrl));
        }
    }
    

    // If it's a public route (login/signup), and the user is already logged in, redirect to /messages
    if (isPublicRoute) {
        // If the session exists and the user is logged in, redirect to the /messages page
        let session = null;
        try {
            session = await getSession()
            if (session?.userId) {
                return NextResponse.redirect(new URL('/messages', req.nextUrl));
            }
            
        } catch (error) {
            console.error("Error decrypting session cookie during public route check:", error);
        }
        
    }

    // If none of the conditions matched, just allow the request to continue
    return NextResponse.next();

}

// Optional matcher configuration to specify which routes the middleware applies to
export const config = {
    matcher: ['/','/signup','/messages/:path*'], // Add all relevant paths
};