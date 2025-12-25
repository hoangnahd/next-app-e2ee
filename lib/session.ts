import 'server-only'
import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { SessionPayload } from './definitions.ts'
 
const secretKey = process.env.SESSION_SECRET
const encodedKey = new TextEncoder().encode(secretKey)
 
export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(encodedKey)
}
 
export async function decrypt(session: string | undefined = '') {
  try {
    const { payload } = await jwtVerify(session, encodedKey, {
      algorithms: ['HS256'],
    })
    return payload
  } catch {
    console.log('Failed to verify session')
  }
}

export async function createSession(userId: string, username:string, profileImage:string, chats:[] ) {
    await deleteSession();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const session = await encrypt({ userId, username, profileImage, chats })
    const cookieStore = await cookies()
   
    cookieStore.set('session', session, {
      httpOnly: true,
      secure: true,
      expires: expiresAt,
      sameSite: 'lax',
      path: '/',
  })
}

export async function deleteSession() {
  console.log("Clearing session...");
  const cookieStore = await cookies()
  cookieStore.delete('session')
}

export async function getSession(): Promise<SessionPayload>  {
  const cookie = (await cookies()).get('session')?.value;

  if(!cookie) {
    throw new Error("Invalid or expired session");
  }

  const session = await decrypt(cookie) as SessionPayload;
  const currentTime = Math.floor(Date.now() / 1000); // Current time in Unix timestamp

  if (!session?.userId || (session?.exp && session.exp < currentTime) || !session?.exp) {

    throw new Error("Invalid or expired session");
  }

  return session;
}


