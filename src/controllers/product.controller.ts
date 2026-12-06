import { Request, Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import { AdminRequest } from "../libs/types/member";
import { ProductInput } from "../libs/types/product";

const productController: T = {};

/** SSR (Adminka) **/

productController.getAllProduct = async (req: Request, res: Response) => {
  try {
    console.log("getAllProduct");
    // TODO: ProductService.getAllProduct (7-bosqich)
    res.send("Products page");
  } catch (err) {
    console.log("Error, getAllProduct", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

productController.createNewProduct = async (
  req: AdminRequest,
  res: Response,
) => {
  try {
    console.log("createNewProduct");
    if (!req.files?.length)
      throw new Errors(HttpCode.INTERNAL_SERVER_ERROR, Message.CREATE_FAILED);

    const data: ProductInput = req.body;
    console.log("data", data);
    data.productImages = req.files.map((ele) => ele.path.replace(/\\/g, "/"));

    // TODO: ProductService.createNewProduct (7-bosqich)
    res.send(data);
  } catch (err) {
    console.log("Error, createNewProduct", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
    res.send(
      `<script>alert("${message}"); window.location.replace("/admin/product/all");</script>`,
    );
  }
};

productController.updateChosenProduct = async (req: Request, res: Response) => {
  try {
    console.log("updateChosenProduct");
    const id = req.params.id;

    // TODO: ProductService.updateChosenProduct (7-bosqich)
    res.status(HttpCode.OK).json({ id: id, input: req.body });
  } catch (err) {
    console.log("Error, updateChosenProduct", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standard.code).json(Errors.standard);
  }
};

export default productController;
