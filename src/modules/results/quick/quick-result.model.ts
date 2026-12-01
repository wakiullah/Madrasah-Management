import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const quickMarkEntrySchema = new Schema(
  {
    subjectName: { type: String, required: true, trim: true },
    obtained: { type: Number, required: true, min: 0, default: 0 },
    isAbsent: { type: Boolean, default: false },
  },
  { _id: false }
);

const quickResultEntrySchema = new Schema(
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
    quickExamId: {
      type: Schema.Types.ObjectId,
      ref: "QuickExam",
      required: true,
    },
    roll: { type: Number, required: true, min: 1 },
    studentName: { type: String, required: true, trim: true },
    fatherName: { type: String, trim: true, default: "" },
    section: { type: String, trim: true, default: "" },
    marks: { type: [quickMarkEntrySchema], default: [] },
    totalObtained: { type: Number, default: 0 },
    totalFullMarks: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    gpa: { type: Number, default: 0 },
    letterGrade: { type: String, default: "F" },
    isPassed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

quickResultEntrySchema.index(
  { institutionId: 1, quickExamId: 1, roll: 1 },
  { unique: true }
);
quickResultEntrySchema.index({
  institutionId: 1,
  quickExamId: 1,
  totalObtained: -1,
});

export type QuickResultEntryDoc = InferSchemaType<
  typeof quickResultEntrySchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const QuickResultEntry: Model<QuickResultEntryDoc> =
  (mongoose.models.QuickResultEntry as Model<QuickResultEntryDoc>) ||
  mongoose.model<QuickResultEntryDoc>(
    "QuickResultEntry",
    quickResultEntrySchema
  );
