export const MORGAN_FORMAT = ":method :url :response-time [:status] \n";
export const AUTH_TIMER = 24; // token amal qilish muddati (soat)
export const DELIVERY_FEE = 3000; // yetkazib berish narxi (won)
export const FREE_DELIVERY_FROM = 50000; // shu summadan boshlab yetkazish bepul

import mongoose from "mongoose";
export const shapeIntoMongooseObjectId = (target: any) => {
  return typeof target === "string"
    ? new mongoose.Types.ObjectId(target)
    : target;
};
