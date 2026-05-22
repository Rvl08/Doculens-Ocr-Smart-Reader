import { sign, verify } from "hono/jwt";
import { JwtPayload } from "@doculens/shared";

/**
 * Sign a new JWT token using HMAC SHA-256 with the provided payload and secret.
 *
 * @param payload Payload containing user information and exp timestamp.
 * @param secret Secret key used to sign the token.
 */
export const signToken = async (payload: JwtPayload, secret: string): Promise<string> => {
  return await sign(payload as unknown as Record<string, unknown>, secret, "HS256");
};

/**
 * Verify and decode an existing JWT token. Throws an error if the token has expired,
 * has an invalid signature, or is malformed.
 *
 * @param token Encoded JWT string.
 * @param secret Secret key used to verify the signature.
 */
export const verifyToken = async (token: string, secret: string): Promise<JwtPayload> => {
  const verified = await verify(token, secret, "HS256");
  return verified as unknown as JwtPayload;
};
