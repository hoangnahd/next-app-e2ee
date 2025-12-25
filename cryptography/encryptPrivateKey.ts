import { AES } from "crypto-es/lib/aes";
import { CBC, Pkcs7 } from "crypto-es/lib/cipher-core";
import { Hex, WordArray } from "crypto-es/lib/core";
import { PBKDF2 } from "crypto-es/lib/pbkdf2";
import { SHA256Algo } from "crypto-es/lib/sha256";

export function encryptPrivateKey(privateKey: string, secret: string, pin: string): string {
  // Combine secret and PIN to create the passphrase
  const passphrase = secret + pin;
  
  // Generate a random salt (16 bytes)
  const salt = WordArray.random(16);
  
  // Derive a 256-bit key using PBKDF2 (100,000 iterations, SHA-256)
  const key = PBKDF2(passphrase, salt, { keySize: 256 / 32, iterations: 100000, hasher: SHA256Algo });
  
  // Generate a random initialization vector (16 bytes for AES-CBC)
  const iv = WordArray.random(16);
  
  // Encrypt using AES in CBC mode with PKCS7 padding
  const encrypted = AES.encrypt(privateKey, key, { iv: iv, mode: CBC, padding: Pkcs7 });
  if(!encrypted.ciphertext) {
    throw new Error("encrypted.ciphertext is null");
  }
  // Concatenate salt, iv, and ciphertext (all hex-encoded) with colons
  return [
    salt.toString(Hex),
    iv.toString(Hex),
    encrypted.ciphertext.toString(Hex)
  ].join(':');
}
export const generateRandomPrivateKey = (): string => {
  // Generate 256 random bytes (2048 bits) and convert to a hex string.
  return WordArray.random(256).toString(Hex);
};
