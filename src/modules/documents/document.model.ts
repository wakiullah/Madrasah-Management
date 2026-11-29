import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const documentRecordSchema = new Schema(
  {
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    sessionId: {
      type: Schema.Types.ObjectId,
      ref: "AcademicSession",
      required: true,
    },
    type: {
      type: String,
      enum: ["PAD", "TESTIMONIAL", "CERTIFICATE", "FORWARDING", "ADMIT_CARD"],
      required: true,
    },
    memoNo: { type: String, required: true, trim: true },
    issueDate: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    studentName: { type: String, trim: true, default: "" },
    recipient: { type: String, trim: true, default: "" },
    body: { type: String, required: true },
    languagePreset: {
      type: String,
      enum: ["BN", "EN", "AR", "MIXED"],
      default: "MIXED",
    },
  },
  { timestamps: true }
);

documentRecordSchema.index({ institutionId: 1, type: 1, createdAt: -1 });
documentRecordSchema.index({ institutionId: 1, memoNo: 1 });

export type DocumentRecordDoc = InferSchemaType<typeof documentRecordSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const DocumentRecord: Model<DocumentRecordDoc> =
  (mongoose.models.DocumentRecord as Model<DocumentRecordDoc>) ||
  mongoose.model<DocumentRecordDoc>("DocumentRecord", documentRecordSchema);
