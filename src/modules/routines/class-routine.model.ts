import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const periodSchema = new Schema(
  {
    periodNo: { type: Number, required: true },
    label: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    isBreak: { type: Boolean, default: false },
  },
  { _id: false }
);

const classRoutineEntrySchema = new Schema(
  {
    day: { type: String, required: true, trim: true },
    periodNo: { type: Number, required: true },
    subject: { type: String, trim: true, default: "" },
    teacherId: { type: String, trim: true, default: "" },
    teacherName: { type: String, trim: true, default: "" },
    room: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const classRoutineSchema = new Schema(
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
    section: { type: String, trim: true, default: "ক" },
    periods: { type: [periodSchema], default: [] },
    entries: { type: [classRoutineEntrySchema], default: [] },
  },
  { timestamps: true }
);

classRoutineSchema.index(
  { institutionId: 1, sessionId: 1, classId: 1, section: 1 },
  { unique: true }
);

export type ClassRoutineDoc = InferSchemaType<typeof classRoutineSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ClassRoutine: Model<ClassRoutineDoc> =
  (mongoose.models.ClassRoutine as Model<ClassRoutineDoc>) ||
  mongoose.model<ClassRoutineDoc>("ClassRoutine", classRoutineSchema);
