
function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  if (modulus === 1n) return 0n;
  let result = 1n;
  base = base % modulus;
  while (exponent > 0n) {
    if (exponent % 2n === 1n) {
      result = (result * base) % modulus;
    }
    exponent = exponent >> 1n; // Equivalent to dividing by 2.
    base = (base * base) % modulus;
  }
  return result;
}

function hexToBytes(hex: string): number[] {
  // Pad with a leading zero if the hex string has an odd length
  if (hex.length % 2 !== 0) {
    hex = "0" + hex;
  }
  const bytes: number[] = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return bytes;
}

export function generatePublicKey(privateKey: string, p:string): string {
  const privKey = BigInt("0x" + privateKey);  // assuming privateKey is a hex string without '0x'
  const modulus = BigInt("0x" + p);
  return modPow(2n, privKey, modulus).toString(16);
}

export function computeSharedKey(currentUserId: string, publicKey: string): string {
  const localStorageKey = `PrivateKey_${currentUserId}`;
  const privateKey = localStorage.getItem(localStorageKey);
  const dh_p = localStorage.getItem("dh_p");
  
  if (privateKey && dh_p) {
    // Compute the shared key using native BigInt
    const sharedKeyBigInt = modPow(
      BigInt("0x" + publicKey),
      BigInt("0x" + privateKey),
      BigInt("0x" + dh_p)
    );
    // Convert the BigInt to a hexadecimal string
    let sharedKeyHex = sharedKeyBigInt.toString(16);
    // Ensure even-length hex string
    if (sharedKeyHex.length % 2 !== 0) {
      sharedKeyHex = "0" + sharedKeyHex;
    }
    // Convert hex string to a byte array
    const keyBytes = hexToBytes(sharedKeyHex);
    // Map each byte to a two-character hex string and join them
    const computedKeyHex = keyBytes
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    return computedKeyHex;
  }
  
  return "";
}