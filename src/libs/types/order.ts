import { ObjectId } from "mongoose";
import { OrderStatus } from "../enums/order.enum";
import { Product } from "./product";
import { Member } from "./member";

export interface OrderItem {
  _id: ObjectId;
  itemQuantity: number;
  itemPrice: number;
  productId: ObjectId;
  orderId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  _id: ObjectId;
  orderTotal: number;
  orderDelivery: number;
  orderStatus: OrderStatus;
  memberId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
  /** aggregate ($lookup) orqali qo'shiladi **/
  orderItems: OrderItem[];
  productData: Product[];
  /** faqat adminka uchun ($lookup) **/
  memberData?: Member[];
}

export interface OrderItemInput {
  itemQuantity: number;
  productId: ObjectId;
  itemPrice?: number;
  orderId?: ObjectId;
}

export interface OrderInquiry {
  page: number;
  limit: number;
  orderStatus: OrderStatus;
}

export interface OrderUpdateInput {
  orderId: string;
  orderStatus: OrderStatus;
}

/** Adminka: status ixtiyoriy (bo'lmasa hammasi) **/
export interface AdminOrderInquiry {
  page: number;
  limit: number;
  orderStatus?: OrderStatus;
}
