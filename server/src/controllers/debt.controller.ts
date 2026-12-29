import type { Request, Response } from "express";
import DebtService from "../services/debt/index.js";
import { ApiResponse } from "../utils/api.response.util.js";
import { DEBT_MESSAGE } from "../constants/response.message.js";
import { toDebtResponse, toPaymentResponse } from "../utils/debt.util.js";
import {
  CreateDebtInput,
  ListDebtsQuery,
  PaymentInput,
  UpdateDebtInput,
} from "../validations/debt.validation.js";

type WithId = Request<{ id: string }>;

export class DebtController {
  static list = async (req: Request, res: Response) => {
    const result = await DebtService.list({
      userId: req.user!.id,
      query: req.query as unknown as ListDebtsQuery,
    });
    ApiResponse.ok(res, DEBT_MESSAGE.LISTED, {
      summary: result.summary,
      debts: result.debts.map(toDebtResponse),
    });
  };

  static get = async (req: WithId, res: Response) => {
    const result = await DebtService.get({
      userId: req.user!.id,
      debtId: req.params.id,
    });
    ApiResponse.ok(res, DEBT_MESSAGE.FETCHED, {
      ...toDebtResponse(result.debt),
      payments: result.payments.map(toPaymentResponse),
    });
  };

  static create = async (
    req: Request<unknown, unknown, CreateDebtInput>,
    res: Response,
  ) => {
    const debt = await DebtService.create({
      userId: req.user!.id,
      input: req.body,
    });
    ApiResponse.created(res, DEBT_MESSAGE.CREATED, toDebtResponse(debt));
  };

  static update = async (
    req: Request<{ id: string }, unknown, UpdateDebtInput>,
    res: Response,
  ) => {
    const debt = await DebtService.update({
      userId: req.user!.id,
      debtId: req.params.id,
      input: req.body,
    });
    ApiResponse.ok(res, DEBT_MESSAGE.UPDATED, toDebtResponse(debt));
  };

  static delete = async (req: WithId, res: Response) => {
    await DebtService.delete({ userId: req.user!.id, debtId: req.params.id });
    ApiResponse.noContent(res);
  };

  static addPayment = async (
    req: Request<{ id: string }, unknown, PaymentInput>,
    res: Response,
  ) => {
    const debt = await DebtService.addPayment({
      userId: req.user!.id,
      debtId: req.params.id,
      input: req.body,
    });
    ApiResponse.created(res, DEBT_MESSAGE.PAYMENT_ADDED, toDebtResponse(debt));
  };

  static deletePayment = async (
    req: Request<{ id: string; paymentId: string }>,
    res: Response,
  ) => {
    const debt = await DebtService.deletePayment({
      userId: req.user!.id,
      debtId: req.params.id,
      paymentId: req.params.paymentId,
    });
    ApiResponse.ok(res, DEBT_MESSAGE.PAYMENT_DELETED, toDebtResponse(debt));
  };
}
