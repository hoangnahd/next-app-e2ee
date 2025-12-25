import { AES } from "crypto-es/lib/aes";
import { CBC, CipherParams, Pkcs7 } from "crypto-es/lib/cipher-core";
import { Hex, Utf8 } from "crypto-es/lib/core";
import { PBKDF2 } from "crypto-es/lib/pbkdf2";
import { SHA256Algo } from "crypto-es/lib/sha256";

/**
 * Decrypt a private key that was encrypted using AES-256-GCM.
 */
export function decryptPrivateKey(encryptedData: string, secret: string, pin: string) {
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format.');
    }
    
    // Convert the hex-encoded salt, iv, and ciphertext back to WordArray objects
    const salt = Hex.parse(parts[0]);
    const iv = Hex.parse(parts[1]);
    const ciphertext = Hex.parse(parts[2]);
    
    const passphrase = secret + pin;
    
    // Re-derive the key using the same salt and PBKDF2 parameters
    const key = PBKDF2(passphrase, salt, { keySize: 256 / 32, iterations: 100000, hasher: SHA256Algo });
    
    // Create a CipherParams object with the ciphertext
    const cipherParams = CipherParams.create({ ciphertext });
    
    // Decrypt using AES in CBC mode with PKCS7 padding
    const decrypted = AES.decrypt(cipherParams, key, { iv: iv, mode: CBC, padding: Pkcs7 });
    
    return decrypted.toString(Utf8);
  }