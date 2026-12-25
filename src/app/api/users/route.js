import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";

const ALLOWED_STATUSES = new Set(["active", "inactive"]);
const SAFE_COLUMNS =
  "id, firstname, lastname, fullname, username, status, created_at, updated_at";

export async function GET() {
  try {
    const [rows] = await db.query(
      `SELECT ${SAFE_COLUMNS} FROM tbl_users ORDER BY id DESC`
    );

    return NextResponse.json({
      success: true,
      message: "ดึงข้อมูลผู้ใช้สำเร็จ",
      total: rows.length,
      data: rows,
    });
  } catch (err) {
    console.error("Database select error:", err);
    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในระบบฐานข้อมูล" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "รูปแบบ JSON ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const rawFirstname = body?.firstname;
    const rawLastname = body?.lastname;
    const rawUsername = body?.username;
    const rawPassword = body?.password;
    const rawStatus = body?.status ?? "active";

    if (
      typeof rawFirstname !== "string" ||
      typeof rawLastname !== "string" ||
      typeof rawUsername !== "string" ||
      typeof rawPassword !== "string" ||
      typeof rawStatus !== "string"
    ) {
      return NextResponse.json(
        { success: false, error: "รูปแบบข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const firstname = rawFirstname.trim();
    const lastname = rawLastname.trim();
    const username = rawUsername.trim();
    const status = rawStatus.trim();

    if (!firstname || !lastname || !username || !rawPassword) {
      return NextResponse.json(
        {
          success: false,
          error:
            "กรุณากรอกข้อมูลให้ครบถ้วน (firstname, lastname, username, password)",
        },
        { status: 400 }
      );
    }

    if (rawPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" },
        { status: 400 }
      );
    }

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, error: "ค่า status ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const [existing] = await db.query(
      "SELECT id FROM tbl_users WHERE username = ? LIMIT 1",
      [username]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: "Username นี้ถูกใช้งานแล้ว" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const [result] = await db.query(
      `INSERT INTO tbl_users (firstname, lastname, username, password, status)
       VALUES (?, ?, ?, ?, ?)`,
      [firstname, lastname, username, hashedPassword, status]
    );

    const [createdRows] = await db.query(
      `SELECT ${SAFE_COLUMNS} FROM tbl_users WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return NextResponse.json(
      {
        success: true,
        message: "เพิ่มข้อมูลผู้ใช้สำเร็จ",
        id: result.insertId,
        data: createdRows[0],
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Database insert error:", err);

    if (err?.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { success: false, error: "ข้อมูลซ้ำในระบบ" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: "เกิดข้อผิดพลาดภายในระบบฐานข้อมูล" },
      { status: 500 }
    );
  }
}