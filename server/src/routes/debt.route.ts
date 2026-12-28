import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { DebtValidation } from "../validations/debt.validation.js";
import { asyncHandler } from "../utils/async.handler.util.js";
import { DebtController } from "../controllers/debt.controller.js";

const debtRoute = Router();

debtRoute.use(authenticate);

debtRoute.get(
  "/",
  validate({ query: DebtValidation.LIST_QUERY }),
  asyncHandler(DebtController.list),
);

debtRoute.post(
  "/",
  validate({ body: DebtValidation.CREATE }),
  asyncHandler(DebtController.create),
);

debtRoute.get(
  "/:id",
  validate({ params: DebtValidation.PARAMS }),
  asyncHandler(DebtController.get),
);

debtRoute.patch(
  "/:id",
  validate({ params: DebtValidation.PARAMS, body: DebtValidation.UPDATE }),
  asyncHandler(DebtController.update),
);

debtRoute.delete(
  "/:id",
  validate({ params: DebtValidation.PARAMS }),
  asyncHandler(DebtController.delete),
);

debtRoute.post(
  "/:id/payments",
  validate({ params: DebtValidation.PARAMS, body: DebtValidation.PAYMENT }),
  asyncHandler(DebtController.addPayment),
);

debtRoute.delete(
  "/:id/payments/:paymentId",
  validate({ params: DebtValidation.PAYMENT_PARAMS }),
  asyncHandler(DebtController.deletePayment),
);

export default debtRoute;
