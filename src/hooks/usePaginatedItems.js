import { useState } from "react";

export const PAGE_SIZE = 5;

export function usePaginatedItems(items) {
  const [requestedPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  return {
    currentItems: items.slice(startIndex, startIndex + PAGE_SIZE),
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex: Math.min(startIndex + PAGE_SIZE, items.length),
  };
}
