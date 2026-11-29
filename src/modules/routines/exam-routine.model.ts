import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const examRoutineEntrySchema = new Schema(
  {
    date: { type: String, required: true, trim: true },
    dayName: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    room: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const examRoutineSchema = new Schema(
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
    classId: {
      type: Schema.Types.ObjectId,
      ref: "ClassRoom",
      required: true,
    },
    examName: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, default: "" },
    entries: { type: [examRoutineEntrySchema], default: [] },
  },
  { timestamps: true }
);

examRoutineSchema.index(
  { institutionId: 1, sessionId: 1, classId: 1, examName: 1 },
  { unique: true }
);

export type ExamRoutineDoc = InferSchemaType<typeof examRoutineSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ExamRoutine: Model<ExamRoutineDoc> =
  (mongoose.models.ExamRoutine as Model<ExamRoutineDoc>) ||
  mongoose.model<ExamRoutineDoc>("ExamRoutine", examRoutineSchema);
