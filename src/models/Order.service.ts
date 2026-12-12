import OrderModel from "../schema/Order.model";
import OrderItemModel from "../schema/OrderItem.model";
import ProductModel from "../schema/Product.model";
import MemberService from "./Member.service";
import { Member } from "../libs/types/member";
import {
  AdminOrderInquiry,
  Order,
  OrderInquiry,
  OrderItemInput,
  OrderUpdateInput,
} from "../libs/types/order";
import { T } from "../libs/types/common";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { OrderStatus } from "../libs/enums/order.enum";
import { ProductStatus } from "../libs/enums/product.enum";
import {
  DELIVERY_FEE,
  FREE_DELIVERY_FROM,
  shapeIntoMongooseObjectId,
} from "../libs/config";
import { ObjectId } from "mongoose";

class OrderService {
  private readonly orderModel;
  private readonly orderItemModel;
  private readonly productModel;
  private readonly memberService;

  constructor() {
    this.orderModel = OrderModel;
    this.orderItemModel = OrderItemModel;
    this.productModel = ProductModel;
    this.memberService = new MemberService();
  }

  public async createOrder(
    member: Member,
    input: OrderItemInput[]
  ): Promise<Order> {
    if (!Array.isArray(input) || input.length === 0)
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

    const memberId = shapeIntoMongooseObjectId(member._id);

    // 1. Narxlarni frontenddan emas, bazadan olamiz
    const productIds = input.map((item) =>
      shapeIntoMongooseObjectId(item.productId)
    );
    const products = await this.productModel
      .find({ _id: { $in: productIds }, productStatus: ProductStatus.PROCESS })
      .lean()
      .exec();

    const items: OrderItemInput[] = input.map((item) => {
      const product = products.find(
        (ele) => String(ele._id) === String(item.productId)
      );
      const quantity = Number(item.itemQuantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1)
        throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
      if (quantity > product.productLeftCount)
        throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);

      return {
        productId: product._id as unknown as ObjectId,
        itemQuantity: quantity,
        itemPrice: product.productPrice,
      };
    });

    // 2. Summa va yetkazib berish narxi
    const amount = items.reduce(
      (total, item) => total + (item.itemPrice as number) * item.itemQuantity,
      0
    );
    const delivery = amount >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;

    // 3. Chek (Order) va uning qatorlari (OrderItem)
    let orderId: ObjectId | null = null;
    try {
      const newOrder = await this.orderModel.create({
        orderTotal: amount + delivery,
        orderDelivery: delivery,
        memberId: memberId,
      });
      orderId = newOrder._id as unknown as ObjectId;

      await this.recordOrderItem(orderId, items);
      return newOrder.toObject() as unknown as Order;
    } catch (err) {
      console.log("Error, model.createOrder", err);
      // Qatorlar yozilmay qolsa, yarim chek bazada qolmasin
      if (orderId) await this.orderModel.deleteOne({ _id: orderId }).exec();
      throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
  }

  private async recordOrderItem(
    orderId: ObjectId,
    items: OrderItemInput[]
  ): Promise<void> {
    const docs = items.map((item) => ({ ...item, orderId: orderId }));
    await this.orderItemModel.insertMany(docs);
  }

  public async getMyOrders(
    member: Member,
    inquiry: OrderInquiry
  ): Promise<Order[]> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    const match = { memberId: memberId, orderStatus: inquiry.orderStatus };

    const result = await this.orderModel
      .aggregate([
        { $match: match },
        { $sort: { updatedAt: -1 } },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
        {
          $lookup: {
            from: "orderItems",
            localField: "_id",
            foreignField: "orderId",
            as: "orderItems",
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "orderItems.productId",
            foreignField: "_id",
            as: "productData",
          },
        },
      ])
      .exec();

    return result as Order[];
  }

  public async updateOrder(
    member: Member,
    input: OrderUpdateInput
  ): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    const orderId = shapeIntoMongooseObjectId(input.orderId);
    const orderStatus = input.orderStatus;

    // Qaysi holatdan qaysi holatga o'tish mumkin
    const allowedChanges: T = {
      [OrderStatus.PAUSE]: [OrderStatus.PROCESS, OrderStatus.DELETE],
      [OrderStatus.PROCESS]: [OrderStatus.FINISH],
    };

    const order = await this.orderModel
      .findOne({ _id: orderId, memberId: memberId })
      .lean()
      .exec();
    if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const currentStatus = order.orderStatus as OrderStatus;
    if (!allowedChanges[currentStatus]?.includes(orderStatus))
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

    // To'lov qilinganda (PAUSE → PROCESS) ombordan ayiramiz
    if (orderStatus === OrderStatus.PROCESS) await this.decreaseStock(orderId);

    const result = await this.orderModel
      .findOneAndUpdate(
        { _id: orderId, memberId: memberId, orderStatus: currentStatus },
        { orderStatus: orderStatus },
        { new: true }
      )
      .lean()
      .exec();
    if (!result) {
      // holat yangilanmasa, ayirilgan sonni qaytaramiz
      if (orderStatus === OrderStatus.PROCESS) await this.increaseStock(orderId);
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);
    }

    // To'lov qilinganda (PAUSE → PROCESS) user'ga 1 ball
    if (orderStatus === OrderStatus.PROCESS)
      await this.memberService.addUserPoint(member, 1);

    return result as unknown as Order;
  }

  /** STOCK (ombordagi son) **/

  private async decreaseStock(orderId: ObjectId): Promise<void> {
    const items = await this.orderItemModel.find({ orderId: orderId }).lean().exec();
    const done: { productId: ObjectId; itemQuantity: number }[] = [];

    for (const item of items) {
      // faqat yetarli bo'lsa ayiramiz: ikki kishi bir vaqtda olsa ham minusga tushmaydi
      const update = await this.productModel
        .updateOne(
          { _id: item.productId, productLeftCount: { $gte: item.itemQuantity } },
          { $inc: { productLeftCount: -item.itemQuantity } }
        )
        .exec();

      if (update.modifiedCount === 0) {
        // birortasi yetmasa, oldin ayirilganlarini qaytaramiz
        for (const ele of done) {
          await this.productModel
            .updateOne({ _id: ele.productId }, { $inc: { productLeftCount: ele.itemQuantity } })
            .exec();
        }
        throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);
      }
      done.push({
        productId: item.productId as unknown as ObjectId,
        itemQuantity: item.itemQuantity,
      });
    }
  }

  private async increaseStock(orderId: ObjectId): Promise<void> {
    const items = await this.orderItemModel.find({ orderId: orderId }).lean().exec();
    for (const item of items) {
      await this.productModel
        .updateOne({ _id: item.productId }, { $inc: { productLeftCount: item.itemQuantity } })
        .exec();
    }
  }

  /** SSR (Adminka) **/

  public async getAllOrders(inquiry: AdminOrderInquiry): Promise<Order[]> {
    const match: T = {};
    if (inquiry.orderStatus) match.orderStatus = inquiry.orderStatus;

    const result = await this.orderModel
      .aggregate([
        { $match: match },
        { $sort: { createdAt: -1 } },
        { $skip: (inquiry.page - 1) * inquiry.limit },
        { $limit: inquiry.limit },
        {
          $lookup: {
            from: "orderItems",
            localField: "_id",
            foreignField: "orderId",
            as: "orderItems",
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "orderItems.productId",
            foreignField: "_id",
            as: "productData",
          },
        },
        {
          $lookup: {
            from: "members",
            localField: "memberId",
            foreignField: "_id",
            as: "memberData",
          },
        },
        // parol adminkaga ham chiqmasin
        { $project: { "memberData.memberPassword": 0 } },
      ])
      .exec();

    return result as Order[];
  }

  public async updateChosenOrder(input: OrderUpdateInput): Promise<Order> {
    const orderId = shapeIntoMongooseObjectId(input.orderId);
    const orderStatus = input.orderStatus;

    // Do'kon egasi uchun ruxsat etilgan o'tishlar
    const allowedChanges: T = {
      [OrderStatus.PAUSE]: [OrderStatus.DELETE],
      [OrderStatus.PROCESS]: [OrderStatus.FINISH, OrderStatus.DELETE],
    };

    const order = await this.orderModel.findById(orderId).lean().exec();
    if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const currentStatus = order.orderStatus as OrderStatus;
    if (!allowedChanges[currentStatus]?.includes(orderStatus))
      throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

    const result = await this.orderModel
      .findOneAndUpdate(
        { _id: orderId, orderStatus: currentStatus },
        { orderStatus: orderStatus },
        { new: true }
      )
      .lean()
      .exec();
    if (!result) throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

    // To'langan buyurtma bekor qilinsa (PROCESS → DELETE), mahsulotlar omborga qaytadi
    if (currentStatus === OrderStatus.PROCESS && orderStatus === OrderStatus.DELETE)
      await this.increaseStock(orderId as unknown as ObjectId);

    return result as unknown as Order;
  }
}

export default OrderService;
