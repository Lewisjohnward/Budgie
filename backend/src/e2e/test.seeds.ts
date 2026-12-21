import { seedDemo } from "../demo/application/services/seed";
import { seedLogin } from "./seeds/auth/login";
import { seedCreateAccount } from "./seeds/budget/account/management/create/seedCreateAccount";
import { seedCreateTransaction } from "./seeds/budget/account/transaction/seedCreateTransaction";
import { seedContextMenuDuplicateOutflowTransaction } from "./seeds/budget/account/transaction/seedContextMenuDuplicateOutflowTransaction";
import { seedDeleteCategoryBase } from "./seeds/budget/allocation/category/delete/seedDeleteCategoryBase";
import { seedDeleteCategoryWithAssigned } from "./seeds/budget/allocation/category/delete/seedDeleteCategoryWithAssigned";
import { seedDeleteCategoryWithTransaction } from "./seeds/budget/allocation/category/delete/seedDeleteCategoryWithTransaction";
import { seedReorderCategory } from "./seeds/budget/allocation/category/reorder/reorderCategory";
import { seedReorderCategoryWithinGroup } from "./seeds/budget/allocation/category/reorder/reorderCategoryWithinGroup";
import { seedDeleteCategoryGroupBase } from "./seeds/budget/allocation/categoryGroup/delete/seedDeleteCategoryGroupBase";
import { seedDeleteCategoryGroupWithAssigned } from "./seeds/budget/allocation/categoryGroup/delete/seedDeleteCategoryGroupWithAssigned";
import { seedDeleteCategoryGroupWithTransaction } from "./seeds/budget/allocation/categoryGroup/delete/seedDeleteCategoryGroupWithTransaction";
import { seedRenameCategoryGroup } from "./seeds/budget/allocation/categoryGroup/rename/renameCategoryGroup";
import { seedReorderCategoryGroups } from "./seeds/budget/allocation/categoryGroup/reorder/reorderCategoryGroups";
import { seedUpdateMemoBase } from "./seeds/budget/allocation/memo/update/seedUpdateMemoBase";
import { seedContextMenuDuplicateMultipleTransactions } from "./seeds/budget/account/transaction/seedContextMenuDuplicateMultipleTransactions";
import { seedContextMenuDeleteOutflowTransaction } from "./seeds/budget/account/transaction/seedContextMenuDeleteOutflowTransaction";
import { seedContextMenuDeleteMultipleTransactions } from "./seeds/budget/account/transaction/seedContextMenuDeleteMultipleTransactions";
import { seedEditNormalTransaction } from "./seeds/budget/account/transaction/seedEditNormalTransaction";
import { seedTransferTransaction } from "./seeds/budget/account/transaction/seedTransferTransaction";
import { seedContextMenuDeleteTransferTransaction } from "./seeds/budget/account/transaction/seedContextMenuDeleteTransferTransaction";
import { seedContextMenuDuplicateTransferTransaction } from "./seeds/budget/account/transaction/seedContextMenuDuplicateTransferTransactions";
import { seedEditTransferTransaction } from "./seeds/budget/account/transaction/seedEditTransferTransaction";
import { seedMoveTransaction } from "./seeds/budget/account/transaction/seedMoveTransaction";

export const seeds = {
  login: seedLogin,

  "update-memo-base": seedUpdateMemoBase,
  "delete-category-group-base": seedDeleteCategoryGroupBase,
  "delete-category-group-with-assigned": seedDeleteCategoryGroupWithAssigned,
  "delete-category-group-with-transaction":
    seedDeleteCategoryGroupWithTransaction,

  "rename-category-group": seedRenameCategoryGroup,

  "delete-category-base": seedDeleteCategoryBase,
  "delete-category-with-assigned": seedDeleteCategoryWithAssigned,
  "delete-category-with-transaction": seedDeleteCategoryWithTransaction,
  "reorder-category-within-group": seedReorderCategoryWithinGroup,
  "reorder-category": seedReorderCategory,
  "reorder-category-groups": seedReorderCategoryGroups,

  "create-account": seedCreateAccount,

  "create-transaction": seedCreateTransaction,
  "create-transfer-transaction": seedTransferTransaction,

  "edit-normal-transaction": seedEditNormalTransaction,
  "edit-transfer-transaction": seedEditTransferTransaction,
  "move-transaction": seedMoveTransaction,

  "context-menu-duplicate-outflow-transaction":
    seedContextMenuDuplicateOutflowTransaction,
  "context-menu-duplicate-multiple-transactions":
    seedContextMenuDuplicateMultipleTransactions,
  "context-menu-duplicate-transfer-transaction":
    seedContextMenuDuplicateTransferTransaction,

  "context-menu-delete-transfer-transaction":
    seedContextMenuDeleteTransferTransaction,
  "context-menu-delete-outflow-transaction":
    seedContextMenuDeleteOutflowTransaction,
  "context-menu-delete-multiple-transactions":
    seedContextMenuDeleteMultipleTransactions,

  demo: seedDemo,
} as const;
