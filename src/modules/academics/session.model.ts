import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const academicSessionSchema = new Schema(
  {
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true }, // যেমন: "২০২৬" বা "২০২৬-২০২৭"
    isCurrent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

academicSessionSchema.index({ institutionId: 1, name: 1 }, { unique: true });

export type AcademicSessionDoc = InferSchemaType<typeof academicSessionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const AcademicSession: Model<AcademicSessionDoc> =
  (mongoose.models.AcademicSession as Model<AcademicSessionDoc>) ||
  mongoose.model<AcademicSessionDoc>("AcademicSession", academicSessionSchema);
