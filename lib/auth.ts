import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  resetLoginAttempts,
} from "@/lib/rateLimit";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid email or password");
        }

        const email = credentials.email.toLowerCase().trim();
        const password = credentials.password;

        if (password.length < 8) {
          throw new Error("Invalid email or password");
        }

        // Check rate limit: 5 failed attempts per email per 15 minutes
        const rateLimitResult = await checkLoginRateLimit(email);
        if (!rateLimitResult.allowed) {
          throw new Error(
            "Too many login attempts. Please try again in 15 minutes."
          );
        }

        await connectToDatabase();

        // Select passwordHash explicitly since it is excluded by default
        const user = await User.findOne({ email }).select("+passwordHash");

        if (!user || !user.passwordHash) {
          await recordFailedLoginAttempt(email);
          throw new Error("Invalid email or password");
        }

        const isPasswordMatch = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!isPasswordMatch) {
          await recordFailedLoginAttempt(email);
          throw new Error("Invalid email or password");
        }

        // Clear failed attempts on successful login
        await resetLoginAttempts(email);

        // Return user without passwordHash
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      // Embed everything into JWT only on initial sign-in
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        const emailToCheck = user.email;
        token.isAdmin = !!(
          emailToCheck &&
          process.env.ADMIN_EMAIL &&
          emailToCheck.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()
        );
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.isAdmin = !!token.isAdmin;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
