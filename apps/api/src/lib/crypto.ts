/**
 * Convert a Uint8Array buffer into a hexadecimal string.
 */
function bufToHex(arr: Uint8Array): string {
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Convert a hexadecimal string into a Uint8Array buffer.
 */
function hexToBuf(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Hash a password using PBKDF2 with SHA-256, 100,000 iterations, and a secure random salt.
 * Returns the hash in `{saltHex}:{hashHex}` format.
 *
 * @param password Raw text password to hash.
 */
export const hashPassword = async (password: string): Promise<string> => {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16)); // 16 bytes random salt

  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    256 // 256 bits = 32 bytes hash
  );

  const saltHex = bufToHex(salt);
  const hashHex = bufToHex(new Uint8Array(derivedBits));

  return `${saltHex}:${hashHex}`;
};

/**
 * Verify a raw password against a previously generated PBKDF2 hash.
 * Utilizes constant-time bitwise comparison to protect against timing attacks.
 *
 * @param password Raw text password to verify.
 * @param stored Hash stored in `{saltHex}:{hashHex}` format.
 */
export const verifyPassword = async (password: string, stored: string): Promise<boolean> => {
  const parts = stored.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [saltHex, hashHex] = parts;
  const salt = hexToBuf(saltHex);
  const storedHash = hexToBuf(hashHex);

  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    256
  );

  const candidateHash = new Uint8Array(derivedBits);

  if (candidateHash.length !== storedHash.length) {
    return false;
  }

  // Constant-time bitwise comparison
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i++) {
    diff |= candidateHash[i] ^ storedHash[i];
  }

  return diff === 0;
};
