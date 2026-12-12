import { isLowStock } from "./inventoryRules.js";

const INVENTORY_STORAGE_KEY = "bill2excel_products";

const initialProducts = [
  {
    id: 1,
    name: "Laptop",
    sku: "PRD-001",
    quantity: 15,
    purchasePrice: 45000,
    sellingPrice: 52000,
  },
  {
    id: 2,
    name: "Wireless Mouse",
    sku: "PRD-002",
    quantity: 8,
    purchasePrice: 400,
    sellingPrice: 650,
  },
  {
    id: 3,
    name: "Keyboard",
    sku: "PRD-003",
    quantity: 25,
    purchasePrice: 700,
    sellingPrice: 1000,
  },
  {
    id: 4,
    name: "Monitor",
    sku: "PRD-004",
    quantity: 3,
    purchasePrice: 8500,
    sellingPrice: 10500,
  },
];

export const INVENTORY_UPDATED_EVENT = "bill2excel:inventory-updated";

export const getInventoryProducts = () => {
  try {
    const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (saved === null) return initialProducts;

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : initialProducts;
  } catch {
    console.error("Unable to load saved products.");
    return initialProducts;
  }
};

export const getLowStockProducts = () =>
  getInventoryProducts().filter((product) => isLowStock(product.quantity));

export const notifyInventoryUpdated = () => {
  window.dispatchEvent(new Event(INVENTORY_UPDATED_EVENT));
};
