import { createDebt } from "./debt.create.service.js";
import { deleteDebt } from "./debt.delete.service.js";
import { getDebt } from "./debt.get.service.js";
import { listDebts } from "./debt.list.service.js";
import { addPayment, deletePayment } from "./debt.payment.service.js";
import { updateDebt } from "./debt.update.service.js";

export default class DebtService {
  static list = listDebts;
  static get = getDebt;
  static create = createDebt;
  static update = updateDebt;
  static delete = deleteDebt;
  static addPayment = addPayment;
  static deletePayment = deletePayment;
}
