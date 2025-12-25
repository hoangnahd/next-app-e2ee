import { AES } from "crypto-es/lib/aes";
import { CBC, Pkcs7 } from "crypto-es/lib/cipher-core";
import { Hex } from "crypto-es/lib/core";


export function encryptMessage(message: string, aesKey: string, aesIv: string): string {
  const encrypted = AES.encrypt(message, Hex.parse(aesKey), {
      iv: Hex.parse(aesIv),
      mode: CBC,
      padding: Pkcs7
  });
  if(!encrypted.ciphertext)
    throw new Error("encrypted.ciphertext is undefine")
  // Return the ciphertext as a hex string instead of Base64
  return encrypted.ciphertext.toString(Hex);
}