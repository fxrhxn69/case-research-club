import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { emailReady, sendEmail } from "./email";

const production = process.env.NODE_ENV === "production";
export const accountsOpen = () => !production || emailReady();
const checkName = async <T extends { name?: string | null }>(data: T) => {
  if (data.name != null && (data.name.trim().length < 1 || data.name.length > 120)) throw new APIError("BAD_REQUEST", { message: "Use a name of 1 to 120 characters" });
  return { data };
};

async function create() {
  return betterAuth({
    database: drizzleAdapter(await getDb(), { provider: "pg", schema }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      // Without email nobody could confirm an address, so sign-up stays closed instead of failing silently.
      disableSignUp: !accountsOpen(),
      revokeSessionsOnPasswordReset: true,
      requireEmailVerification: production,
      sendResetPassword: async ({ user, url }) => {
        await sendEmail({ to: user.email, subject: "Reset your CRC password", text: `Reset your password: ${url}` });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendEmail({ to: user.email, subject: "Confirm your CRC email", text: `Confirm your email: ${url}` });
      },
    },
    user: { additionalFields: { role: { type: "string", required: false, input: false } } },
    databaseHooks: { user: { create: { before: checkName }, update: { before: checkName } } },
    rateLimit: { storage: "database", window: 60, max: 100 },
    plugins: [nextCookies()],
  });
}
let instance: ReturnType<typeof create> | undefined;
export const getAuth = () => (instance ??= create());
