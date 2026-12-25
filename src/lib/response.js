import { NextResponse } from "next/server";

export const ok = (data, message = "ok", status = 200) =>
  NextResponse.json({ success: true, data, message }, { status });

export const fail = (message, status = 400) =>
  NextResponse.json({ success: false, data: null, message }, { status });
