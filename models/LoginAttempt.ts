import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILoginAttempt extends Document {
  email: string;
  createdAt: Date;
}

const LoginAttemptSchema = new Schema<ILoginAttempt>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      // Automatically expire after 15 minutes (900 seconds)
      expires: 900,
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for fast queries by email within time windows
LoginAttemptSchema.index({ email: 1, createdAt: -1 });

const LoginAttempt: Model<ILoginAttempt> =
  mongoose.models.LoginAttempt ||
  mongoose.model<ILoginAttempt>("LoginAttempt", LoginAttemptSchema);

export default LoginAttempt;
