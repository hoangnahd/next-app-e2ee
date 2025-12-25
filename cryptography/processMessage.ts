/**
 * Recovers the original message from a final padded message.
 * 
 * The final message is assumed to be constructed as:
 *   finalMessage = lengthHeader (4 bytes) || paddedMessage
 * where paddedMessage = originalMessage || 16 random bytes || extra random padding.
 *
 * @param finalMessage - The Buffer containing the final padded message.
 * @returns The original message as a UTF-8 string.
 */

export function recoverMessage(finalMessage: Buffer): string {
    // 1. Extract the first 4 bytes as the length header.
    const lengthHeader = finalMessage.slice(0, 4);
    
    // 2. Read the original message length (in bytes) from the header.
    const originalLength = lengthHeader.readUInt32BE(0);
    
    // 3. The remainder of the message is the padded message.
    const paddedMessage = finalMessage.slice(4);
    
    // 4. The original message is the first "originalLength" bytes of the padded message.
    const originalMessageBuffer = paddedMessage.slice(0, originalLength);
    
    // Convert the original message Buffer to a UTF-8 string.
    return originalMessageBuffer.toString("utf8");
  }
  
  export function constructPayload(keyFingerprint: string, msgKey: string, payload: Buffer) {
    try {
      const authKeyIdBuffer = Buffer.from(keyFingerprint, 'hex'); // 8 bytes
      const msgKeyBuffer = Buffer.from(msgKey, 'hex');              // 16 bytes
      return Buffer.concat([authKeyIdBuffer, msgKeyBuffer, payload]);
    } catch(err) {
      console.error(err)
    }
    
  }
  
  export function extractMessageParts(finalMessage: Buffer | string): {
    authKeyId: string;
    msgKey: string;
    encryptedMessage: Buffer;
  } {
    const messageBuffer: Buffer =
    typeof finalMessage === "string" ? Buffer.from(finalMessage, "hex") : finalMessage;
  
    // Must be at least 8 bytes (authKeyId) + 16 bytes (msgKey)
    if (messageBuffer.length <= 24) {
      throw new Error("Final message is too short to contain authKeyId and msgKey.");
    }
    const authKeyIdBuffer = messageBuffer.slice(0, 8);
    const msgKeyBuffer = messageBuffer.slice(8, 8 + 16);
    const encryptedMessage = messageBuffer.slice(8 + 16);
  
    return {
      authKeyId: authKeyIdBuffer.toString("hex"),
      msgKey: msgKeyBuffer.toString("hex"),
      encryptedMessage: encryptedMessage,
    };
  }