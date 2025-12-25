import { createChat, fetchChatList, getContacts } from "@/lib/action";
import { IChat, IUser, SessionPayload } from "@/lib/definitions"
import { Search } from "@mui/icons-material"
import { useEffect, useState } from "react";
import { Contact } from "./Contact";
import { useRouter } from "next/navigation";
import { ChatItemLazyDecrypt } from "./ChatItemLazyDecrypt";

export const ChatList = ({currentUser}:{currentUser: SessionPayload}) => {

    const [isFocus, setIsFocus] = useState(false);
    const [searchValue, setSearchValue] = useState("");
    const [contacts, setContacts] = useState<IUser[]>();
    const [chatList, setChatList] = useState<IChat[]>();

    const router = useRouter();
    
    const handleChatCreation = async (userId: string) => {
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
    }

    // Fetch the current user when the component mounts.
      useEffect(() => {
        async function fetchUserData() {
          try {
            // Fetch chat list in parallel.
            const [chats] = await Promise.all([fetchChatList()]);
            setChatList(chats);
          } catch (error) {
            console.error("Error fetching user data:", error);
          }
        }
        fetchUserData();
    }, []);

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
        else 
          setContacts(undefined);
    
      }, [searchValue, currentUser, isFocus]);

    return (
        <div className="h-screen relative">
          <div className="flex flex-col px-5 py-5 h-full text-white border-r">
            <strong className="font-bold text-2xl ml-1">{currentUser.username}</strong>
            <div className="flex flex-row w-full mt-2 items-center relative">
              <div className="w-7 absolute left-2 bg-transparent border-none cursor-pointer">
                <Search sx={{ color: "white" }} />
              </div>

              <input
                className="border min-w-[240px]"
                style={{ 
                  backgroundColor: "rgb(0, 0, 0)",
                  borderRadius: "9999px", // Makes it fully rounded like a pill
                  paddingLeft: "33px",
                  paddingRight: "33px",
                  height: "36px"
                }}
                placeholder="Search..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setTimeout(() => setIsFocus(false), 200)}
              />

              
            </div>
            {isFocus && contacts && contacts.length > 0 ? (
              <div className="flex flex-col gap-2 items-start">
                <div className="flex flex-col gap-2 mt-2 w-full">
                  {contacts.map((user: IUser) => (
                    <button
                      key={user._id}
                      onClick={() => handleChatCreation(user._id)}
                      className="flex items-center space-x-2 w-full bg-zinc-900 bg-opacity-15 hover:bg-zinc-700 transition duration-200 ease-in-out rounded-xl p-2"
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
    )
}