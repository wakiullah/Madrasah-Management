import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const quickSubjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    fullMarks: { type: Number, required: true, min: 1, default: 100 },
    passMarks: { type: Number, required: true, min: 0, default: 33 },
    groupName: { type: String, trim: true, default: "" },
    isOptional: { type: Boolean, default: false },
  },
  { _id: false }
);

const quickExamSchema = new Schema(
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
    className: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    resultType: {
      type: String,
      enum: ["GRADE", "NON_GRADE"],
      default: "GRADE",
    },
    subjects: {
      type: [quickSubjectSchema],
      required: true,
      validate: [
        (val: unknown[]) => val.length > 0,
        "কমপক্ষে একটি বিষয় যুক্ত করুন",
      ],
    },
    examDate: { type: String, trim: true, default: "" },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

quickExamSchema.index({
  institutionId: 1,
  sessionId: 1,
  className: 1,
  isArchived: 1,
});

export type QuickExamDoc = InferSchemaType<typeof quickExamSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const QuickExam: Model<QuickExamDoc> =
  (mongoose.models.QuickExam as Model<QuickExamDoc>) ||
  mongoose.model<QuickExamDoc>("QuickExam", quickExamSchema);
