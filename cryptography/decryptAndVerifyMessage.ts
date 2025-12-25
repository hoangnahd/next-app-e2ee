import { AES } from "crypto-es/lib/aes";
import { CBC, CipherParams, Pkcs7 } from "crypto-es/lib/cipher-core";
import { Hex, Utf8 } from "crypto-es/lib/core";
import { extractMessageParts } from "./processMessage";
import { computeAesKeyAndIv, computeAuthKeyId, computeMsgKey } from "./computeVerifyKey";

function decryptMessage(encryptedMessage: string, aesKey: string, aesIv: string): string {
    // Create a CipherParams object from the hex-encoded ciphertext.
    const cipherParams = CipherParams.create({
      ciphertext: Hex.parse(encryptedMessage)
    });
  
    // Now decrypt using the CipherParams object.
    const decrypted = AES.decrypt(cipherParams, Hex.parse(aesKey), {
      iv: Hex.parse(aesIv),
      mode: CBC,
      padding: Pkcs7
    });
  
    return decrypted.toString(Utf8);
}

export function decryptAndVerifyMessage(
  finalMessage: Buffer | string,
  sharedKeyHex: string,
  direction: 1 | 0
): { plaintext: string; verified: boolean } {
  // 1. Extract the parts.
  const { authKeyId, msgKey, encryptedMessage } = extractMessageParts(finalMessage);
  
  // 2. Verify that the message is intended for this shared key.
  const expectedAuthKeyId = computeAuthKeyId(sharedKeyHex);

  if (expectedAuthKeyId !== authKeyId) {
    throw new Error("authKeyId mismatch. Message not intended for this shared key.");
  }
  
  // 3. Compute the AES key and IV from the shared key and the extracted msgKey.
  const { aesKey, aesIv } = computeAesKeyAndIv(sharedKeyHex, msgKey, direction);
  // 4. Decrypt the encrypted data.
  const plaintext = decryptMessage(encryptedMessage.toString("hex"), aesKey, aesIv);
  // 5. Optionally verify the decrypted plaintext.
  const verified = computeMsgKey(sharedKeyHex, plaintext, direction) === msgKey;

  return { plaintext, verified };
}