import { Hono } from "hono";

import { itemsRouter } from "../modules/items/items.routes.js";

export const router = new Hono().route("/items", itemsRouter);
