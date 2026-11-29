import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const studentSchema = new Schema(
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
    roll: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    fatherName: { type: String, required: true, trim: true },
    motherName: { type: String, trim: true, default: "" },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE"],
      default: "MALE",
    },
    status: {
      type: String,
      enum: ["ACTIVE", "PASSED", "TRANSFERRED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true }
);

studentSchema.index(
  { institutionId: 1, sessionId: 1, classId: 1, section: 1, roll: 1 },
  { unique: true }
);
studentSchema.index({ institutionId: 1, normalizedPhone: 1 });
studentSchema.index({ institutionId: 1, name: "text", fatherName: "text" });

export type StudentDoc = InferSchemaType<typeof studentSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Student: Model<StudentDoc> =
  (mongoose.models.Student as Model<StudentDoc>) ||
  mongoose.model<StudentDoc>("Student", studentSchema);
