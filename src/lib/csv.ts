import { NextResponse } from "next/server";

function csvEscape(value: string) {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/**
 * CSV që hapet saktë në Excel: BOM UTF-8 (që "ë" dhe "ç" të shfaqen mirë) dhe rreshti `sep=,`
 * (që Excel ta ndajë në kolona edhe kur Windows-i përdor ";" si ndarës, si në cilësimet shqip).
 */
export function csvResponse(rows: string[][], filename: string) {
  const body = rows.map((row) => row.map((cell) => csvEscape(cell ?? "")).join(",")).join("\r\n");
  return new NextResponse(`﻿sep=,\r\n${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
