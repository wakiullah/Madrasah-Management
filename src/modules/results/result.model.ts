import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const markEntrySchema = new Schema(
  {
    subjectName: { type: String, required: true, trim: true },
    obtained: { type: Number, required: true, min: 0, default: 0 },
    isAbsent: { type: Boolean, default: false },
  },
  { _id: false }
);

const examResultSchema = new Schema(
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
    examId: {
      type: Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },
    classId: {
      type: Schema.Types.ObjectId,
      ref: "ClassRoom",
      required: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    marks: { type: [markEntrySchema], default: [] },
    totalObtained: { type: Number, default: 0 },
    totalFullMarks: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    gpa: { type: Number, default: 0 },
    letterGrade: { type: String, default: "F" },
    isPassed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

examResultSchema.index(
  { institutionId: 1, examId: 1, studentId: 1 },
  { unique: true }
);
examResultSchema.index({ institutionId: 1, examId: 1, totalObtained: -1 });

export type ExamResultDoc = InferSchemaType<typeof examResultSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ExamResult: Model<ExamResultDoc> =
  (mongoose.models.ExamResult as Model<ExamResultDoc>) ||
  mongoose.model<ExamResultDoc>("ExamResult", examResultSchema);
