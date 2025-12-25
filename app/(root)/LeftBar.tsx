"use client";

import { useEffect, useState } from "react";
import { getSession } from "@/lib/action";
import Loading from "./loading";
import { SessionPayload } from "@/lib/definitions";
import { ChatList } from "@/components/ChatList";
import dynamic from "next/dynamic";

// Dynamically import PasscodeForm so it's only loaded when needed
const DynamicPasscodeForm = dynamic(() => import('@/components/PasscodeForm'));

export default function LeftBar() {
  // Declare all hooks unconditionally.
  
  const [currentUser, setCurrentUser] = useState<SessionPayload>();
 
  // Prepare a localStorage key for the private key.
  const localStorageKey = currentUser ? `PrivateKey_${currentUser.userId}` : null;

  useEffect(() => {
    async function fetchUserData() {
      try {
        const session = await getSession();
        if (!session) return;
        setCurrentUser(session);
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    }
    fetchUserData();
  }, []);

  

  // Determine what to render based on loading status and data availability.
  let content = <Loading />;
  if (currentUser && localStorageKey && !localStorage.getItem(localStorageKey)) {
    // Render the PasscodeForm if no private key is stored.
    content = (
      <DynamicPasscodeForm
        accountId={currentUser.userId}
      />
    );
  } else if(currentUser) {
    // Render the main LeftBar UI.
    content = <ChatList currentUser={currentUser} />
  }

  return content;
}
