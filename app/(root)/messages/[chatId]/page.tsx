"use client"

import { ChatBox } from "@/components/ChatBox";
import { computeSharedKey } from "@/cryptography/genKey";
import { fetchChatDetail, getSession, sendMessage, updateSeenMessages } from "@/lib/action";
import { getCachedDecryptedMessage, cacheDecryptedMessage, secureHandleMessage} from "@/lib/utils";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { socket } from "@/socket";
import { setTimeout } from "timers";
import Loading from "../../loading";
import { IChat, IDecryptedMessage, IMessage, IUser, SessionPayload } from "@/lib/definitions";
import { useUserActivity } from "@/components/TrackUserActivity";
import { decryptAndVerifyMessage } from "@/cryptography/decryptAndVerifyMessage";
import { recoverMessage } from "@/cryptography/processMessage";
import { HeadChat } from "@/components/HeadChat";
import { BottomChat } from "@/components/BottomChat";

const handleEncryptedMessage =  (encryptedPayload:string, direction: 1 | 0, keyHex:string): string => {
    if (!keyHex || !encryptedPayload) {
        console.error("Some params is missing!");
        return "";
    }
  
    try {
        const { plaintext, verified } = decryptAndVerifyMessage(
            encryptedPayload,
            keyHex,
            direction
        );
        if (!verified) {
            console.error("Message verification failed:", encryptedPayload);
            return "";
        }
        const finalMessage = Buffer.from(plaintext, "hex");
        const msgRecovered = recoverMessage(finalMessage);
        return msgRecovered;
    } catch (error) {
        console.error("Error processing message:", error);
        return "";
    }
}

export default function Home() {
    const { chatId } = useParams();
    const { isActive } = useUserActivity();
    // State variables.
    const [currentUser, setCurrentUser] = useState<SessionPayload>();
    const [decryptedMessages, setDecryptedMessages] = useState<IDecryptedMessage[]>();
    const [other, setOther] = useState<IUser>();
    const [keyHex, setKeyHex] = useState("");
    const [initiator, setInitiator] = useState("");

    // Compute the shared key (keyHex) when other and currentUser are available.
    useEffect(() => {
        if (other?.publicKey && currentUser) {
            const dh_p = localStorage.getItem("dh_p");
            if (dh_p) {
                const computeKeyHex = computeSharedKey(currentUser?.userId, other?.publicKey);
                setKeyHex(computeKeyHex);
            }
        }
    }, [other, currentUser]);
    // Inside your component, useEffect that checks and updates seen status
    useEffect(() => {
        async function checkAndUpdateSeen() {
          if (
            !decryptedMessages ||
            !currentUser ||
            !chatId
          ) {
            return;
          }
          
          if(!isActive) {
            console.log("User is inactive: ", isActive);
            return;
          }
            
          // Get the last decrypted message (assuming they are sorted in order)
          const lastMessage = decryptedMessages[decryptedMessages.length - 1];
      
          // Check if the current user is already in the seenBy array.
          if (lastMessage.seenBy && lastMessage.seenBy.includes(currentUser.userId)) {
            // Already marked as seen; no need to update.
            return;
          }
      
          // Update the message on the server and get its msgId
          const msgId = await updateSeenMessages(chatId as string);
          socket.emit("update seen by",  msgId, chatId );
      
          // Update the local state for decryptedMessages so that the last message includes the current user's ID in seenBy.
          setDecryptedMessages((prevMessages) => {
            if (!prevMessages || prevMessages.length === 0) return prevMessages;
            const updatedMessages = [...prevMessages];
            const lastIndex = updatedMessages.length - 1;
            const messageToUpdate = updatedMessages[lastIndex];
            // Add current user's ID if not already included
            if (messageToUpdate && messageToUpdate.seenBy && !messageToUpdate.seenBy.includes(currentUser.userId)) {
              updatedMessages[lastIndex] = {
                ...messageToUpdate,
                seenBy: [...messageToUpdate.seenBy, currentUser.userId],
              };
            }
            return updatedMessages;
          });
        }
      
        // Run the check on every tick or whenever dependencies change.
        checkAndUpdateSeen();
    }, [decryptedMessages, currentUser, chatId, isActive]);
    // Fetch session and chat details on mount.
    useEffect(() => {
        async function getUserAndChat() {
            try {
                const session = await getSession();
                const response = await fetchChatDetail(chatId);
                const chatDetail: IChat = response?.chat || null;
                if(session)
                    setCurrentUser(session);
                if (chatDetail.initiator) 
                    setInitiator(chatDetail.initiator);
                    // Identify the "other" user (assuming a two‑person chat)
                if(chatDetail.members[0])
                    setOther(chatDetail.members[0]);
                if(chatDetail.messages && chatDetail.messages.length > 0 && keyHex) {
                    const processed = chatDetail.messages
                    .map((msg) => {
                    if (!msg) return null; // additional safety check if needed
                    const direction = initiator === msg.sender ? 1 : 0;
                    const message = handleEncryptedMessage(msg.encryptedPayload, direction, keyHex);
                    const keyType = msg.type == "text" ? "text" : null;
                    if (!keyType) {
                        console.error("Message is missing type");
                        return null;
                    }
                    // Remove keys to avoid duplicates.
                    // Rename the unwanted properties so they're marked as intentionally unused.
                    const { encryptedPayload: _encryptedPayload, type: _type, ...rest } = msg;
                    
                    return message ? { ...rest, [keyType]: message } : null;
                    })
                    .filter((m) => m !== null);

                    setDecryptedMessages(processed);
                }
            } catch (error) {
                console.error("Error fetching chat details", error);
            }
        }
        getUserAndChat();
    }, [chatId, keyHex]);
    // Socket event listeners.
    useEffect(() => {
        function onNewMessage(fullPayload: IMessage) {
            const direction = initiator === fullPayload.sender ? 1 : 0;
            const message = handleEncryptedMessage(fullPayload?.encryptedPayload, direction, keyHex);
            const keyType = fullPayload?.type;
            const { encryptedPayload: _encryptedPayload, type: _type, ...rest } = fullPayload;
            if (message) {
                setTimeout(() => 
                setDecryptedMessages((prevMessages) => {
                    const safePrev: IDecryptedMessage[] = prevMessages ?? [];
                    return [
                        ...safePrev,
                        { ...rest, [keyType]: message },
                    ]
                }), 100
                );
            }
        }
        function onUpdate(user: IUser) {
            if (!user || !user.lastActivate || !user._id) return;
            setOther((prevOther) => {
                if (prevOther && user._id === prevOther._id) {
                    return { ...prevOther, lastActivate: user.lastActivate };
                }
                return prevOther;
            });
        }
        function onSeenBy(data: { msgId: string; userId: string }) {
            setDecryptedMessages((prevMessages) => {
                if (!prevMessages) return prevMessages;
        
                return prevMessages.map((msg) => {
                    if (msg._id === data.msgId && msg.seenBy && !msg.seenBy.includes(data.userId)) {
                        console.log("[...msg.seenBy, data.userId]: ", [...msg.seenBy, data.userId]);
                        return {
                            ...msg,
                            seenBy: [...msg.seenBy, data.userId],
                        };
                    }
                    return msg;
                });
            });
        }
        
        socket.on("receive-message", onNewMessage);
        socket.on("update", onUpdate);
        socket.on("message update seenBy", onSeenBy);
        return () => {
            socket.off("receive-message", onNewMessage);
            socket.off("update", onUpdate);
            socket.off("message update seenBy", onSeenBy);
        };
    }, [keyHex, initiator]);

    const handleSendMessage = async (message:string): Promise<Boolean> => {
        // Guard clause: Ensure currentUser is defined
        if (!currentUser || !keyHex) {
            console.error("currentUser is undefined");
            return false;
        }
        const direction = initiator === currentUser.userId ? 1 : 0;
        const payloadObj = await secureHandleMessage(direction, chatId as string, message, keyHex);
        if (!payloadObj) {
            console.error("fullPayload is undefined or null");
            return false;
        }
        const payloadHex = Buffer.from(JSON.stringify(payloadObj)).toString("hex");
        const res = await sendMessage(payloadHex);
        
        if (res && res._id) {
            const payload2socket = {
                ...res,
                chatId: chatId,
                authKeyId: payloadObj.keyFingerprint,
                msgKey: payloadObj.msgKey,
                encryptedMessage: payloadObj.encryptedMsg,
            }
            const payload2socketHex = Buffer.from(JSON.stringify(payload2socket)).toString("hex");
            socket.emit("send-message", payload2socketHex);
            // Optionally, update UI immediately.
            const cachedData = await getCachedDecryptedMessage(chatId as string);
            const newMessage = {
                text: message,
                sender: currentUser?.userId,
                type: "text",
                ...res
            }
            if (!cachedData || cachedData._id !== newMessage?._id) 
                cacheDecryptedMessage(chatId as string, newMessage._id, newMessage.text, newMessage.createdAt);
            
            setTimeout(() => 
                setDecryptedMessages((prevMessages) => {
                    const safePrev: IDecryptedMessage[] = prevMessages ?? [];
                    return [
                        ...safePrev,
                        newMessage,
                    ];
                }), 100
            );
            return true;
        } else {
            console.error("Failed to send message");
            return false;
        }
    }

    if (!currentUser || !other || !keyHex) return <Loading />
    // Log whenever DHConfig changes

    return (
        <div className="flex flex-col justify-between h-screen">
            <div className="text-white flex flex-col h-18 border-b border-zinc-800 p-4">
                <HeadChat other={other}/>
            </div>
            <div className="flex overflow-auto h-screen antialiased text-white text-lg m-6">
                <ChatBox messages={decryptedMessages} other={other} currentUserId={currentUser?.userId} />
            </div>
            <div className="w-full mb-5 px-10 bg-none">
                <BottomChat handleSendMessage={handleSendMessage}/>
            </div>
        </div>
   
    )
}