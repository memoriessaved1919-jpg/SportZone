import { Request, Response } from "express";
import { T } from "../libs/types/common";
import { ExtendedRequest } from "../libs/types/member";
import {
  AdminOrderInquiry,
  OrderInquiry,
  OrderUpdateInput,
} from "../libs/types/order";
import { OrderStatus } from "../libs/enums/order.enum";
import OrderService from "../models/Order.service";
import Errors, { HttpCode, Message } from "../libs/Errors";

const orderService = new OrderService();

const orderController: T = {};

orderController.createOrder = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("createOrder");
    const result = await orderService.createOrder(req.member, req.body);

    res.status(HttpCode.CREATED).json(result);
  } catch (err) {
    console.log("Error, createOrder", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

orderController.getMyOrders = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("getMyOrders");
    const { page, limit, orderStatus } = req.query;

    if (!Object.values(OrderStatus).includes(orderStatus as OrderStatus))
      throw new Errors(HttpCode.BAD_REQUEST, Message.NO_DATA_FOUND);

    const inquiry: OrderInquiry = {
      page: Math.max(Number(page) || 1, 1),
      limit: Math.min(Math.max(Number(limit) || 5, 1), 50),
      orderStatus: orderStatus as OrderStatus,
    };
    const result = await orderService.getMyOrders(req.member, inquiry);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getMyOrders", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

orderController.updateOrder = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("updateOrder");
    const input: OrderUpdateInput = req.body;
    const result = await orderService.updateOrder(req.member, input);

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, updateOrder", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

/** SSR (Adminka) **/

orderController.getAllOrders = async (req: Request, res: Response) => {
  try {
    console.log("getAllOrders");
    const { status, page } = req.query;

    // status berilmasa yoki noto'g'ri bo'lsa — barcha buyurtmalar
    const orderStatus = Object.values(OrderStatus).includes(status as OrderStatus)
      ? (status as OrderStatus)
      : undefined;

    const inquiry: AdminOrderInquiry = {
      page: Math.max(Number(page) || 1, 1),
      limit: 20,
      orderStatus,
    };
    const data = await orderService.getAllOrders(inquiry);

    res.render("orders", {
      orders: data,
      activeStatus: orderStatus ?? "ALL",
      page: inquiry.page,
      limit: inquiry.limit,
    });
  } catch (err) {
    console.log("Error, getAllOrders", err);
    res.redirect("/admin/login");
  }
};

orderController.updateChosenOrder = async (req: Request, res: Response) => {
  try {
    console.log("updateChosenOrder");
    const input: OrderUpdateInput = req.body;
    const result = await orderService.updateChosenOrder(input);

    res.status(HttpCode.OK).json({ data: result });
  } catch (err) {
    console.log("Error, updateChosenOrder", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

export default orderController;
