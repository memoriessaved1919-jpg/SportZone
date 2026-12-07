export const MORGAN_FORMAT = ":method :url :response-time [:status] \n";
export const AUTH_TIMER = 24; // token amal qilish muddati (soat)

import mongoose from "mongoose";
export const shapeIntoMongooseObjectId = (target: any) => {
  return typeof target === "string"
    ? new mongoose.Types.ObjectId(target)
    : target;
};
