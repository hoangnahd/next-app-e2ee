
import { Hex, WordArray } from "crypto-es/lib/core";

/**
 * Converts a CryptoJS WordArray to a Node.js Buffer.
 * @param wordArray - The CryptoJS WordArray.
 * @returns A Buffer representing the WordArray.
 */

function wordArrayToBuffer(wordArray: WordArray): Buffer {
  // Convert the WordArray to a hex string, then create a Buffer from it.
  return Buffer.from(wordArray.toString(Hex), 'hex');
}

export function paddingMsg(messageData: Buffer): Buffer {
  // Create a 4-byte length header for the original message length.
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(messageData.length, 0);

  // Generate 16 random bytes using CryptoJS.
  const randomWordArray16 = WordArray.random(16);
  const randomBytes = wordArrayToBuffer(randomWordArray16);

  // Append the 16 random bytes to the original message.
  const msgRandomBytes = Buffer.concat([messageData, randomBytes]);

  // Calculate padding length so that the total length is a multiple of 16.
  const totalLength = msgRandomBytes.length;
  let padLength = 16 - (totalLength % 16);
  if (padLength === 0) {
    padLength = 16;
  }

  // Generate random padding of the computed length using CryptoJS.
  const randomWordArrayPad = WordArray.random(padLength);
  const padding = wordArrayToBuffer(randomWordArrayPad);

  // Concatenate the message (with its 16 random bytes) and the extra padding.
  const paddedMessage = Buffer.concat([msgRandomBytes, padding]);

  // Prepend the 4-byte length header to the padded message.
  const finalMessage = Buffer.concat([lengthBuffer, paddedMessage]);

  return finalMessage;
}