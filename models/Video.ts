import mongoose, { Schema, Document, Model } from "mongoose";

export interface IVideo extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  videoUrl: string;
  videoKey?: string;
  thumbnailUrl: string;
  thumbnailKey?: string;
  durationSeconds: number;
  viewsCount: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VideoSchema = new Schema<IVideo>(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      default: "",
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    videoUrl: {
      type: String,
      required: [true, "Video URL is required"],
      trim: true,
    },
    videoKey: {
      type: String,
      default: "",
    },
    thumbnailUrl: {
      type: String,
      required: [true, "Thumbnail URL is required"],
      trim: true,
    },
    thumbnailKey: {
      type: String,
      default: "",
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for homepage query sorting by published & recent
VideoSchema.index({ isPublished: 1, createdAt: -1 });

const Video: Model<IVideo> =
  mongoose.models.Video || mongoose.model<IVideo>("Video", VideoSchema);

export default Video;
