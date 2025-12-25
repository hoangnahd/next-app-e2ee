export const updateExpireTime = () => {
  const expireTime = Date.now() + 60000; // Extend session by 60 seconds
  localStorage.setItem("expireTime", expireTime.toString()); // Store as string
};

export const checkUserActive = (lastActive:Date | undefined) => {
  if(!lastActive) {
    return;
  }
  const oneMinuteAgo = new Date(Date.now() - 1000 * 60);
  return new Date(lastActive) > oneMinuteAgo;
};

// Done
export const handlePassCodeSubmit = async (
  code: string,
  accountId: string,
  secret: string,
  p:string,
  encryptedKey: string | undefined,
  publicKey: string | undefined
): Promise<boolean> => {
  try {

      const storageKey = `PrivateKey_${accountId}`;
      if((!publicKey && encryptedKey) || (!encryptedKey && publicKey)) {
        console.error("Integrity check failed");
        return false;
      }

      if(localStorage.getItem(storageKey))
        return true;

      if(encryptedKey) {
        const {decryptPrivateKey} = await import("@/cryptography/decryptPrivateKey");
        const privateKey = await decryptPrivateKey(encryptedKey, secret, code);
        localStorage.setItem(storageKey, privateKey);
        return true;
      }
      
      if(!p) {
        console.error("Missing dh_p");
        return false;
      }
      // Dynamically load functions needed to generate a new key.
      const {generateRandomPrivateKey, encryptPrivateKey} = await import ('@/cryptography/encryptPrivateKey');
      const {generatePublicKey} = await import ("@/cryptography/genKey")

      // 1. Generate random 2048-bit private key
      const privateKey = generateRandomPrivateKey();

      // 2. Encrypt the private key using code & secret
      const encryptedData = await encryptPrivateKey(privateKey, secret, code);

      const newPublicKey = generatePublicKey(privateKey, p);    
      localStorage.setItem(storageKey, privateKey);
      
      const {updateUser} = await import("@/lib/action")
      await updateUser(newPublicKey.toString(), encryptedData)

      return true;
  } catch (err) {
    console.error("Error during key generation/encryption:", err);
    alert("There was an error processing your code. Please try again.");
    return false;
  }
};
// Done
export async function getCachedDecryptedMessage(
  chatId: string
): Promise<{ _id: string; text: string } | null> {
  if (!("caches" in window)) {
    const cached = localStorage.getItem(`decrypted_${chatId}`);
    if (!cached) return null;
    try {
      const lastMessage: { _id: string; text: string } = JSON.parse(cached);
      return lastMessage;
    } catch (error) {
      console.error("Error parsing cached decrypted message from localStorage:", error);
      localStorage.removeItem(`decrypted_${chatId}`);
      return null;
    }
  }

  try {
    const cache = await caches.open("decrypted-messages-cache");
    const key = new Request(`http://localhost:3000/decrypted/${chatId}`);
    const response = await cache.match(key);
    if (!response) return null;
    const text = await response.text();
    const lastMessage: { _id: string; text: string } = JSON.parse(text);
    return lastMessage;
  } catch (error) {
    console.error("Error retrieving cached decrypted message:", error);
    try {
      const cache = await caches.open("decrypted-messages-cache");
      const key = new Request(`http://localhost:3000/decrypted/${chatId}`);
      await cache.delete(key);
    } catch (err) {
      console.error("Error deleting cache entry:", err);
    }
    return null;
  }
}
// Done
export const cacheDecryptedMessage = async (
  chatId: string,
  messageId: string,
  decryptedText: string,
  createdAt: Date
) => {
  const payload = { _id: messageId, text: decryptedText };

  function dispatchCacheUpdate() {
    if (typeof window !== "undefined") {
      const event = new CustomEvent("decryptedMessageCached", {
        detail: { chatId, _id: messageId, createdAt }
      });
      console.log("Dispatching event from cacheDecryptedMessage", event.detail);
      window.dispatchEvent(event);
    }
  }

  if (!("caches" in window)) {
    localStorage.setItem(`decrypted_${chatId}`, JSON.stringify(payload));
    dispatchCacheUpdate();
    return;
  }

  try {
    const cache = await caches.open("decrypted-messages-cache");
    const key = new Request(`http://localhost:3000/decrypted/${chatId}`);
    const response = new Response(JSON.stringify(payload), {
      headers: { "Content-Type": "application/json" }
    });
    await cache.put(key, response);
    dispatchCacheUpdate();
  } catch (error) {
    console.error("Error putting in cache:", error);
  }
};

export const secureHandleMessage = async (direction: 1 | 0, chatId:string, message:string, keyHex:string) => {
  if (!keyHex || !message || !chatId) return null;

  const {paddingMsg} = await import("@/cryptography/paddingMsg");
  const {computeMsgKey, computeAuthKeyId, computeAesKeyAndIv} = await import("@/cryptography/computeVerifyKey")
  const {encryptMessage} = await import("@/cryptography/encryptMessage")

  // const direction = initiator === currentUser.userId ? 1 : 0;
  const messageData = Buffer.from(message, "utf-8");
  const paddedMessage = paddingMsg(messageData);
  const hexPayload = paddedMessage.toString("hex");
  const msgKey = computeMsgKey(keyHex, hexPayload, direction);
  const { aesKey, aesIv } = computeAesKeyAndIv(keyHex, msgKey, direction);
  const encryptedMsg = encryptMessage(hexPayload, aesKey, aesIv);
  const keyFingerprint = computeAuthKeyId(keyHex);
  //Construct payload
  const payloadObj = {
      type: "text",
      timeStamp: Date.now() + 10000,
      encryptedMsg: encryptedMsg,
      chatId: chatId,
      keyFingerprint: keyFingerprint,
      msgKey: msgKey
  };

  return payloadObj;
};