/**
 * SportZone: sinov mahsulotlarini bazaga qo'shish
 * Ishga tushirish: npm run seed
 * Qayta ishga tushirsa ham takrorlanmaydi (nom + o'lcham bo'yicha yangilaydi).
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import ProductModel from "../schema/Product.model";
import {
  ProductCollection,
  ProductSize,
  ProductStatus,
  ProductType,
} from "../libs/enums/product.enum";
import { ProductInput } from "../libs/types/product";

const products: ProductInput[] = [
  {
    productName: "Nike Mercurial Vapor 15",
    productBrand: "Nike",
    productCollection: ProductCollection.FOOTBALL,
    productType: ProductType.SHOES,
    productSize: ProductSize.SIZE_265,
    productPrice: 189000,
    productLeftCount: 12,
    productDesc: "Lightweight football boots for fast players on firm ground.",
    productImages: ["uploads/products/seed-football-boots-red.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Adidas Predator Elite",
    productBrand: "Adidas",
    productCollection: ProductCollection.FOOTBALL,
    productType: ProductType.SHOES,
    productSize: ProductSize.SIZE_275,
    productPrice: 175000,
    productLeftCount: 8,
    productDesc: "Control-focused football boots with a grippy upper.",
    productImages: ["uploads/products/seed-football-boots-blue.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Pro Match Football",
    productBrand: "Molten",
    productCollection: ProductCollection.FOOTBALL,
    productType: ProductType.BALL,
    productSize: ProductSize.FREE,
    productPrice: 59000,
    productLeftCount: 30,
    productDesc: "Size 5 match ball, thermally bonded panels.",
    productImages: ["uploads/products/seed-match-ball.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Indoor Game Basketball",
    productBrand: "Wilson",
    productCollection: ProductCollection.BASKETBALL,
    productType: ProductType.BALL,
    productSize: ProductSize.FREE,
    productPrice: 69000,
    productLeftCount: 20,
    productDesc: "Size 7 composite leather ball for indoor courts.",
    productImages: ["uploads/products/seed-basketball.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Court Pro Basketball Shoes",
    productBrand: "Under Armour",
    productCollection: ProductCollection.BASKETBALL,
    productType: ProductType.SHOES,
    productSize: ProductSize.SIZE_280,
    productPrice: 159000,
    productLeftCount: 10,
    productDesc: "High-cushion basketball shoes with ankle support.",
    productImages: ["uploads/products/seed-basketball-shoes.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Dri-Fit Training T-Shirt",
    productBrand: "Nike",
    productCollection: ProductCollection.FITNESS,
    productType: ProductType.CLOTHING,
    productSize: ProductSize.M,
    productPrice: 39000,
    productLeftCount: 40,
    productDesc: "Breathable quick-dry shirt for gym and running.",
    productImages: ["uploads/products/seed-training-tshirt.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Adjustable Dumbbell 20kg",
    productBrand: "Bowflex",
    productCollection: ProductCollection.FITNESS,
    productType: ProductType.EQUIPMENT,
    productSize: ProductSize.FREE,
    productPrice: 129000,
    productLeftCount: 6,
    productDesc: "Single dumbbell, adjustable from 2 to 20 kg.",
    productImages: ["uploads/products/seed-dumbbell.png"],
    productStatus: ProductStatus.PROCESS,
  },
  {
    productName: "Pro Staff Tennis Racket",
    productBrand: "Wilson",
    productCollection: ProductCollection.TENNIS,
    productType: ProductType.EQUIPMENT,
    productSize: ProductSize.FREE,
    productPrice: 249000,
    productLeftCount: 5,
    productDesc: "Control racket, 97 sq in head, strung.",
    productImages: ["uploads/products/seed-tennis-racket.png"],
    productStatus: ProductStatus.PROCESS,
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URL as string);
  console.log("MongoDB connection succeed");

  for (const product of products) {
    await ProductModel.findOneAndUpdate(
      { productName: product.productName, productSize: product.productSize },
      product,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`✔ ${product.productName} (${product.productSize})`);
  }

  console.log(`\n${products.length} ta mahsulot tayyor.`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.log("Seed error:", err);
  await mongoose.disconnect();
  process.exit(1);
});
