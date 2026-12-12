export const MAX_STOCK_QUANTITY = 100;
export const LOW_STOCK_THRESHOLD = 20;

export const isLowStock = (quantity) =>
  Number(quantity) < LOW_STOCK_THRESHOLD;
