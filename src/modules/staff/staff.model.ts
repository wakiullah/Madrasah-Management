import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const staffSchema = new Schema(
  {
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["TEACHER", "STAFF"],
      default: "TEACHER",
    },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: "" },
    monthlySalary: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

staffSchema.index({ institutionId: 1, type: 1, isActive: 1 });
staffSchema.index({ institutionId: 1, normalizedPhone: 1 });

export type StaffDoc = InferSchemaType<typeof staffSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Staff: Model<StaffDoc> =
  (mongoose.models.Staff as Model<StaffDoc>) ||
  mongoose.model<StaffDoc>("Staff", staffSchema);
