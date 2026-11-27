import { createHash, randomBytes } from "crypto";

/** Token i rastësishëm për link-e (rivendosje fjalëkalimi, impersonation). */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}

/** Në databazë ruhet vetëm hash-i — një rrjedhje e DB-së nuk zbulon token-a të vlefshëm. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
