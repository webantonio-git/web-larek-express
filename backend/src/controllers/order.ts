import {
  Request,
  Response,
  NextFunction,
} from 'express';
import { faker } from '@faker-js/faker';
import mongoose from 'mongoose';
import Product from '../models/product';

type OrderBody = {
  payment: 'card' | 'online';
  email: string;
  phone: string;
  address: string;
  total: number;
  items: string[];
};

const createOrder = async (
  req: Request<unknown, unknown, OrderBody>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      payment,
      email,
      phone,
      address,
      total,
      items,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ message: 'Список товаров не может быть пустым' });
      return;
    }

    const products = await Product.find({ _id: { $in: items } });

    if (products.length !== items.length) {
      res.status(400).json({ message: 'Некоторые товары не найдены' });
      return;
    }

    const prices = products.map((p) => p.price);

    if (prices.some((p) => p === null || p === undefined)) {
      res.status(400).json({ message: 'В заказе есть товар без цены' });
      return;
    }

    const sum = (prices as number[]).reduce((acc, p) => acc + p, 0);

    if (sum !== total) {
      res.status(400).json({ message: 'Сумма заказа не совпадает с total' });
      return;
    }

    if (!payment || (payment !== 'card' && payment !== 'online')) {
      res.status(400).json({ message: 'Некорректный способ оплаты' });
      return;
    }

    if (!email || !phone || !address) {
      res.status(400).json({ message: 'Не заполнены контактные данные' });
      return;
    }

    const orderId = faker.string.uuid();

    res.status(200).json({
      id: orderId,
      total: sum,
    });
  } catch (err: unknown) {
    if (err instanceof mongoose.Error.CastError) {
      res.status(400).json({ message: 'Неверный формат id товара' });
      return;
    }

    next(err as Error);
  }
};

export default createOrder;
