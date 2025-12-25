import { SHA256 } from 'crypto-es/lib/sha256.js';
import { Hex } from 'crypto-es/lib/core.js';
import { SHA1 } from 'crypto-es/lib/sha1.js';

export const computeMsgKey = (keyHex: string, payload:string, direction: 1 | 0) : string => {

  const x = direction === 0 ? 8 : 0; // direction===0 means messages from the remote side, so x=8.
  // IMPORTANT: When working with hex strings, every byte = 2 hex characters.
  // Extract 32 bytes from key starting at offset (88 + x) in bytes → 64 hex characters.
  const keyFragment = Hex.parse(
    keyHex.substring((88 + x) * 2, (88 + x) * 2 + 64)
  );
   const payloadParsed = Hex.parse(payload);
  
  // Compute msg_key_large = SHA256(keyFragment + payload)
  const msgKeyLarge = SHA256(keyFragment.concat(payloadParsed)).toString();

  return msgKeyLarge.substring(16, 16 + 32);
} 
export function computeAesKeyAndIv(
  keyHex: string,
  msgKey: string,
  direction: 1 | 0
): { aesKey: string, aesIv: string } {
  
  // For MTProto 2.0: x = 0 for originator's messages, x = 8 for incoming messages.
  const x = direction === 0 ? 8 : 0; // direction===0 means messages from the remote side, so x=8.
  
  // Compute sha256_a = SHA256( msgKey + substr(key, x, 36) )
  // Extract 36 bytes from key starting at offset x → 72 hex characters.
  const partA = keyHex.substring(x * 2, x * 2 + 72);
  const sha256_a = SHA256(msgKey + partA).toString();
  
  // Compute sha256_b = SHA256( substr(key, 40+x, 36) + msgKey )
  // Extract 36 bytes from key starting at offset (40+x) → 72 hex characters.
  const partB = keyHex.substring((40 + x) * 2, (40 + x) * 2 + 72);
  const sha256_b = SHA256(partB + msgKey).toString();
  
  // Construct aes_key and aes_iv.
  // aes_key = substr(sha256_a, 0, 8 bytes) + substr(sha256_b, 8, 16 bytes) + substr(sha256_a, 24, 8 bytes)
  // In hex: 8 bytes = 16 hex chars, 16 bytes = 32 hex chars.
  const aesKey = 
    sha256_a.substring(0, 16) +
    sha256_b.substring(16, 16 + 32) +
    sha256_a.substring(48, 48 + 16);
  
  // aes_iv = substr(sha256_b, 0, 8 bytes) + substr(sha256_a, 8, 16 bytes) + substr(sha256_b, 24, 8 bytes)
  const aesIv = 
    sha256_b.substring(0, 16) +
    sha256_a.substring(16, 16 + 32) +
    sha256_b.substring(48, 48 + 16);
  
  return { aesKey, aesIv };
}

export const computeAuthKeyId = (authKey: Buffer | string): string => {
  // Convert authKey to a hex string.
  const keyHex = typeof authKey === 'string' 
    ? authKey 
    : authKey.toString('hex');

  // Convert the hex string to a CryptoJS WordArray.
  const keyWordArray = Hex.parse(keyHex);

  // Compute the SHA1 hash as a WordArray.
  const sha1Hash = SHA1(keyWordArray);

  // Convert the hash to a hex string.
  const sha1Hex = sha1Hash.toString(Hex);

  // Extract the lower 64 bits (last 16 hex characters, i.e. 8 bytes).
  const authKeyId = sha1Hex.slice(-16);

  return authKeyId;
};