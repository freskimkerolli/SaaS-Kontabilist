export const DOCUMENT_TYPE_LABELS: Record<"INVOICE" | "EXPENSE" | "DOCUMENT", string> = {
  INVOICE: "Faturë",
  EXPENSE: "Shpenzim",
  DOCUMENT: "Dokument",
};

export const PAYMENT_STATUS_LABELS: Record<"PAID" | "LATE" | "PENDING", string> = {
  PAID: "Paguar",
  LATE: "Vonuar",
  PENDING: "Në pritje",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  CLIENT_CREATED: "Klient i ri",
  CLIENT_UPDATED: "Klient u përditësua",
  CLIENT_STATUS_CHANGED: "Statusi i klientit u ndryshua",
  PAYMENT_CREATED: "Pagesë e re",
  PAYMENT_MARKED_PAID: "Pagesë e paguar",
  PAYMENT_DELETED: "Pagesë u fshi",
  PAYMENT_DUPLICATED: "Pagesë u përsërit",
  STAFF_INVITED: "Anëtar stafi i ri",
  STAFF_STATUS_CHANGED: "Statusi i stafit u ndryshua",
  TASK_CREATED: "Detyrë e re",
  TASK_COMPLETED: "Detyrë u përfundua",
  TASK_REOPENED: "Detyrë u rihap",
  TASK_DELETED: "Detyrë u fshi",
  DOCUMENT_REVIEWED: "Dokument u shqyrtua",
  DOCUMENT_DELETED: "Dokument u fshi",
  MISSING_REQUEST_CREATED: "Kërkesë dokumenti e re",
  MISSING_REQUEST_RESOLVED: "Kërkesë dokumenti u zgjidh",
  MISSING_REQUEST_DELETED: "Kërkesë dokumenti u fshi",
};
