import connectToDatabase from "@/lib/mongodb";
import LoginAttempt from "@/models/LoginAttempt";

const MAX_LOGIN_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;
const WINDOW_MS = WINDOW_MINUTES * 60 * 1000;

export interface RateLimitCheckResult {
  allowed: boolean;
  attemptsCount: number;
  remainingAttempts: number;
}

/**
 * Check if the given email is currently rate-limited (max 5 failed attempts in 15 mins).
 */
export async function checkLoginRateLimit(
  email: string
): Promise<RateLimitCheckResult> {
  const normalizedEmail = (email || "").toLowerCase().trim();
  if (!normalizedEmail) {
    return { allowed: true, attemptsCount: 0, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  try {
    await connectToDatabase();

    const windowStart = new Date(Date.now() - WINDOW_MS);
    const attemptsCount = await LoginAttempt.countDocuments({
      email: normalizedEmail,
      createdAt: { $gte: windowStart },
    });

    const allowed = attemptsCount < MAX_LOGIN_ATTEMPTS;
    const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - attemptsCount);

    return {
      allowed,
      attemptsCount,
      remainingAttempts,
    };
  } catch (error) {
    console.error("Rate limit check error:", error);
    // On error, do not completely lock out users, allow attempt
    return { allowed: true, attemptsCount: 0, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }
}

/**
 * Record a failed login attempt for the given email.
 */
export async function recordFailedLoginAttempt(email: string): Promise<void> {
  const normalizedEmail = (email || "").toLowerCase().trim();
  if (!normalizedEmail) return;

  try {
    await connectToDatabase();
    await LoginAttempt.create({
      email: normalizedEmail,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Failed to record login attempt:", error);
  }
}

/**
 * Reset failed attempts on successful login.
 */
export async function resetLoginAttempts(email: string): Promise<void> {
  const normalizedEmail = (email || "").toLowerCase().trim();
  if (!normalizedEmail) return;

  try {
    await connectToDatabase();
    await LoginAttempt.deleteMany({ email: normalizedEmail });
  } catch (error) {
    console.error("Failed to reset login attempts:", error);
  }
}
