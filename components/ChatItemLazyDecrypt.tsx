
import { computeSharedKey } from "@/cryptography/genKey";
import { cacheDecryptedMessage, getCachedDecryptedMessage } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { Contact } from "./Contact";
import { ChatItemLazyDecryptProps, IDecryptedMessage, IMessage } from "@/lib/definitions";
import { socket } from "@/socket";
import { decryptAndVerifyMessage } from "@/cryptography/decryptAndVerifyMessage";
import { recoverMessage } from "@/cryptography/processMessage";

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

export const ChatItemLazyDecrypt: React.FC<ChatItemLazyDecryptProps> = ({ chat, currentUserId, router }) => {

  const other  = chat?.members[0];
  const [keyHex, setKeyHex] = useState<string>();
  const [decryptedMessage, setDecryptedMessage] = useState<IDecryptedMessage>()
  const [lastMessage, setLastMessage] = useState<IMessage>(chat?.lastMessage);

  useEffect(() => {
    socket.on("receive-message", (fullPayload: IMessage) => setLastMessage(fullPayload));
    
    return () => {
      socket.off("receive-message", (fullPayload: IMessage) => setLastMessage(fullPayload));
    };
  }, []);
  
  const ref = useRef(null);
  // Compute the shared key (keyHex) when other and currentUser are available.
  useEffect(() => {
    if (!keyHex) {
        const dh_p = localStorage.getItem("dh_p");
        const otherPubKey = other?.publicKey ? other?.publicKey : "";
        if (dh_p && otherPubKey) {
          const computeKeyHex = computeSharedKey(currentUserId, otherPubKey);
          setKeyHex(computeKeyHex);
        }
        else 
          console.log("User doest not contain public key")
    }
  }, [keyHex, other?.publicKey]);

  // Reset constructMessage when chat or lastMessage changes
  useEffect(() => {
    setDecryptedMessage(undefined);
  }, [chat?._id, lastMessage?._id]);
  // Listen for cache updates
  useEffect(() => {
    const handleCacheUpdate = async (e: Event) => {
      const { chatId, _id, createdAt } = (e as CustomEvent).detail;
      if (chatId === chat?._id && _id !== lastMessage?._id) {
        const cachedData = await getCachedDecryptedMessage(chatId);
        if (cachedData) {
          setDecryptedMessage({
            _id: lastMessage._id,
            sender: lastMessage.sender,
            [lastMessage.type]: cachedData.text,
            createdAt: createdAt,
            updatedAt: lastMessage.updatedAt,
            seenBy: lastMessage.seenBy
          });
        }
      }
    };

    window.addEventListener('decryptedMessageCached', handleCacheUpdate);
    return () => {
      window.removeEventListener('decryptedMessageCached', handleCacheUpdate);
    };
  }, [chat?._id]);

  useEffect(() => {
    // This flag helps prevent state updates if the component unmounts
    let isActive = true;
    let observer: IntersectionObserver | null = null;
  
    async function checkCacheAndSetupObserver() {
      // First, check if there's a valid cached message.
      const cachedData = await getCachedDecryptedMessage(chat?._id);
      if (!isActive) return; // Stop if the effect was cleaned up.
  
      if (cachedData && cachedData._id === lastMessage?._id) {
        setDecryptedMessage({
          _id: lastMessage._id,
          sender: lastMessage.sender,
          [lastMessage.type]: cachedData.text,
          createdAt: lastMessage.createdAt,
          updatedAt: lastMessage.updatedAt,
          seenBy: lastMessage.seenBy
        });
        // If the cache is valid, we don’t need to set up the observer.
        return;
      } else {
        console.log("Message is not cached.");
      }

      // console.log("Setting up observer...")
      // console.log("keyhex: ", keyHex)
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            // console.log("entry.isIntersecting: ", entry.isIntersecting)
            if (entry.isIntersecting && keyHex) {
              
              try {
                const direction = chat?.initiator === lastMessage.sender ? 1 : 0;
                const msgRecovered = handleEncryptedMessage(lastMessage?.encryptedPayload, direction, keyHex)
                if (msgRecovered) {
                  // Cache the decrypted message along with its message ID.
                  cacheDecryptedMessage(chat?._id, lastMessage._id, msgRecovered, lastMessage.createdAt);
                  setDecryptedMessage({
                    _id: lastMessage._id,
                    sender: lastMessage.sender,
                    [lastMessage.type]: msgRecovered,
                    createdAt: lastMessage.createdAt,
                    updatedAt: lastMessage.updatedAt,
                    seenBy: lastMessage.seenBy
                  });
                }
              } catch (error) {
                console.error("Error processing message:", error);
              }
              if (observer) {
                observer.disconnect();
              }
            }
          });
        },
        { threshold: 0.1 } // Trigger when at least 10% of the element is visible.
      );
  
      if (ref.current && observer) {
        // console.log("Observer attached to:", ref.current);
        observer.observe(ref.current);
      } 
      // else {
      //   console.log("ref.current is null; observer not attached.");
      // }
    }
  
    checkCacheAndSetupObserver();
  
    // Cleanup: mark inactive and disconnect observer.
    return () => {
      isActive = false;
      if (observer) {
        observer.disconnect();
      }
    };
  }, [chat?._id, lastMessage?._id, keyHex]);
  
  if(!chat || !currentUserId) return;
  return (
    <button
      key={chat?._id}
      onClick={() => router.push(`/messages/${chat?._id}`)}
      ref={ref}
      className="flex items-center space-x-2 w-full bg-zinc-900 hover:bg-zinc-800 transition duration-200 ease-in-out rounded-xl p-2"
    >
      <Contact
        username={other.username}
        profileImage={other.profileImage}
        currentUserId={currentUserId}
        id={other._id}
        lastMessage = {decryptedMessage}
      />
    </button>
  );
};