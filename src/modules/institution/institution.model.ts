import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const institutionSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    nameBn: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true, default: "" },
    nameAr: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: ["MADRASA", "SCHOOL", "BOTH"],
      default: "MADRASA",
    },
    eiinOrCode: { type: String, trim: true, default: "" },
    establishedYear: { type: String, trim: true, default: "" },
    address: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    logoUrl: { type: String, trim: true, default: "" },
    headSignatureUrl: { type: String, trim: true, default: "" },
    padTopText: {
      type: String,
      trim: true,
      default: "বিসমিল্লাহির রাহমানির রাহীম",
    },
    headTitle: {
      type: String,
      trim: true,
      default: "প্রধান শিক্ষক / মুহতামিম",
    },
    headName: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type InstitutionDoc = InferSchemaType<typeof institutionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Institution: Model<InstitutionDoc> =
  (mongoose.models.Institution as Model<InstitutionDoc>) ||
  mongoose.model<InstitutionDoc>("Institution", institutionSchema);
