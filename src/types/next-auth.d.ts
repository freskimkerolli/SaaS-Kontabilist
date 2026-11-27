import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role: "ADMIN" | "CLIENT" | "OWNER";
    firmId: string | null;
    clientId: string | null;
    staffRole: "OWNER" | "MEMBER" | null;
    impersonatorId?: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "CLIENT" | "OWNER";
      firmId: string | null;
      clientId: string | null;
      staffRole: "OWNER" | "MEMBER" | null;
      /** ID e pronarit të platformës kur ai ka hyrë "si" ky përdorues. */
      impersonatorId: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "ADMIN" | "CLIENT" | "OWNER";
    firmId: string | null;
    clientId: string | null;
    staffRole: "OWNER" | "MEMBER" | null;
    impersonatorId?: string | null;
  }
}
