// types/next-auth.d.ts

import NextAuth from "next-auth";
import { SessionPayload } from "@lib/definitions";

declare module "next-auth" {
  interface Session {
    user: SessionPayload; // Extending the default session structure with your custom SessionPayload
  }
}
