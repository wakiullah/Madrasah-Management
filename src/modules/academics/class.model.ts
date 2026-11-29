import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const classRoomSchema = new Schema(
  {
    institutionId: {
      type: Schema.Types.ObjectId,
      ref: "Institution",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true }, // যেমন: "প্রথম শ্রেণি", "হিফজ বিভাগ"
    numericOrder: { type: Number, default: 1 },
    sections: { type: [String], default: ["ক"] },
    subjects: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

classRoomSchema.index({ institutionId: 1, name: 1 }, { unique: true });
classRoomSchema.index({ institutionId: 1, numericOrder: 1 });

export type ClassRoomDoc = InferSchemaType<typeof classRoomSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ClassRoom: Model<ClassRoomDoc> =
  (mongoose.models.ClassRoom as Model<ClassRoomDoc>) ||
  mongoose.model<ClassRoomDoc>("ClassRoom", classRoomSchema);
