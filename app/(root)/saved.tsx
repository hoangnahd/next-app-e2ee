"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Search } from "@mui/icons-material";
import { Contact } from "@/components/Contact";
import { useRouter } from "next/navigation";
import { createChat, getSession, getContacts, fetchDHConfig, fetchChatList } from "@/lib/action";
import PasscodeForm from "@/components/PasscodeForm";
import Loading from "./loading";
import { ChatItemLazyDecrypt } from "@/components/ChatItemLazyDecrypt";
import { IChat, IUser, SessionPayload, UserKeys } from "@/lib/definitions";

export default function LeftBar() {
  // Declare all hooks unconditionally.
  const [contacts, setContacts] = useState<IUser[]>();
  const [chatList, setChatList] = useState<IChat[]>();
  const [currentUser, setCurrentUser] = useState<SessionPayload>();
  const [DH, setDH] = useState<UserKeys>();
  const [isFocus, setIsFocus] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();
  const inputRef = useRef(null);
  // Prepare a localStorage key for the private key.
  const localStorageKey = currentUser ? `PrivateKey_${currentUser.userId}` : null;

  // Fetch the current user when the component mounts.
  useEffect(() => {
    async function fetchUserData() {
      try {
        const session = await getSession();
        if (!session) return;
        setCurrentUser(session);
  
        // Fetch chat list in parallel.
        const [chats] = await Promise.all([fetchChatList()]);
        setChatList(chats);
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    }
    fetchUserData();
  }, []);
  

  // Fetch the DH config (dh_p) if no private key is stored.
  useEffect(() => {
    if (!localStorageKey) return;
    const storeKey = localStorage.getItem(localStorageKey);
    async function fetchAndSetDH() {
      const dh = await fetchDHConfig();
      if (!dh) {
        throw new Error("Integrity check failed or DH not provided");
      }
      localStorage.setItem("dh_p", dh?.p);
      setDH(dh);
    }
    if (!storeKey) {
      fetchAndSetDH();
    }
  }, [localStorageKey]);

  // Update the loading state when currentUser and either DH or a stored private key are available.
  useEffect(() => {
    if (localStorageKey && (DH || localStorage.getItem(localStorageKey))) {
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  }, [localStorageKey, DH]);

  // Fetch contacts when search value or currentUser changes and input is focused.
  useEffect(() => {
    async function fetchContacts(userId: string) {
      try {
        const contactsData = await getContacts(searchValue);
        setContacts(contactsData);
      } catch (error) {
        console.error("Error fetching contacts:", error);
      }
    }

    if(isFocus && currentUser)
      fetchContacts(currentUser?.userId);
    else if(!currentUser)
      console.error("Current user is not present");

  }, [searchValue, currentUser, isFocus]);

  // Handler for creating or navigating to a chat.

  const handleChatCreation = useCallback(async (userId: string) => {
    if (!userId || !currentUser?.userId) {
      console.error("User ID is missing or currentUser is undefined");
      return;
    }
    try {
      const chatId = await createChat(userId, currentUser.userId);
      if (chatId) {
        router.push(`/messages/${chatId}`);
      } else {
        console.error("Failed to create or retrieve chat ID");
      }
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  }, [currentUser, router]);


  // Determine what to render based on loading status and data availability.
  let content = <div></div>;
  if (isLoading) {
    // While loading, you can render null (or a minimal spinner)
    content = <Loading />;
  } else if (localStorageKey && !localStorage.getItem(localStorageKey) && currentUser && DH?.p) {
    // Render the PasscodeForm if no private key is stored.
    content = (
      <PasscodeForm
        accountId={currentUser.userId}
        P={DH?.p}
        encryptedPrivateKey={DH?.encryptedKey}
        publicKey={DH?.publicKey}
      />
    );
  } else if(currentUser) {
    // Render the main LeftBar UI.
    content = (
      <div className="h-screen relative">
        <div className="flex flex-col px-5 py-5 h-full text-white border-r">
          <strong className="font-bold text-2xl ml-1">{currentUser.username}</strong>
          <div className="flex flex-row w-full mt-2 rounded-full items-center relative">
            <button className="w-7 absolute left-1 z-10 bg-transparent border-none">
              <Search sx={{ color: "white" }} />
            </button>
            <div className="flex items-center justify-center w-full">
              <input
                ref={inputRef}
                className="border glass-effect rounded-full min-w-[240px] opacity-85 h-9 px-[33px]"
                style={{ backgroundColor: "rgb(30, 30, 30)" }}
                placeholder="Search..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setTimeout(() => setIsFocus(false), 200)}
              />
            </div>
          </div>
          {isFocus && contacts && contacts.length > 0 ? (
            <div className="flex flex-col gap-2 items-start">
              <div className="flex flex-col gap-2 mt-2 w-full">
                {contacts.map((user: IUser) => (
                  <button
                    key={user._id}
                    onClick={() => handleChatCreation(user._id)}
                    className="flex items-center space-x-2 w-full bg-white bg-opacity-15 hover:bg-zinc-700 transition duration-200 ease-in-out rounded-xl p-2"
                  >
                    <Contact
                      username={user.username}
                      profileImage={user.profileImage}
                      currentUserId={currentUser.userId}
                      id={user._id}                   
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 mt-5 w-full">
              {chatList && chatList
                .sort(
                  (a, b) =>
                    new Date(b?.lastMessage?.createdAt).getTime() -
                    new Date(a?.lastMessage?.createdAt).getTime()
                )
                .map((chat) => (
                  
                  <ChatItemLazyDecrypt
                    key={chat?._id} // Added key prop here.
                    chat={chat} 
                    currentUserId={currentUser?.userId}
                    router={router}
                  />
                ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return content;
}
