import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import db from '../../lib/db';

const ALLOWED_STATUSES = new Set(['active', 'inactive']);

// ============================================================================
// GET Function (src/app/api/users/route.js)
// ============================================================================
/**
 * Route Handler สำหรับ HTTP Method: GET
 * ทำหน้าที่ดึงข้อมูลผู้ใช้ทั้งหมดจากตาราง tbl_users
 */
export async function GET() {
  try {
    const [rows] = await db.query(
      'SELECT id, firstname, fullname, lastname, password, username, status FROM tbl_users'
    );

    return NextResponse.json({
      success: true,
      message: 'ดึงข้อมูลผู้ใช้สำเร็จ',
      total: rows.length,
      data: rows,
    });
  } catch (err) {
    console.error('Database select error:', err);
    return NextResponse.json(
      { success: false, error: 'เกิดข้อผิดพลาดภายในระบบฐานข้อมูล' },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST Function (src/app/api/users/route.js)
// ============================================================================
/**
 * Route Handler สำหรับ HTTP Method: POST
 * ทำหน้าที่เพิ่มข้อมูลผู้ใช้ใหม่ลงตาราง tbl_users พร้อมแฮชรหัสผ่าน
 */
export async function POST(req) {
  try {
    const body = await req.json();

    const rawFirstname = body?.firstname;
    const rawFullname = body?.fullname;
    const rawLastname = body?.lastname;
    const rawUsername = body?.username;
    const rawPassword = body?.password;
    const rawStatus = body?.status ?? 'active';

    if (
      typeof rawFirstname !== 'string' ||
      typeof rawFullname !== 'string' ||
      typeof rawLastname !== 'string' ||
      typeof rawUsername !== 'string' ||
      typeof rawPassword !== 'string' ||
      typeof rawStatus !== 'string'
    ) {
      return NextResponse.json(
        { error: 'รูปแบบข้อมูลไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const firstname = rawFirstname.trim();
    const fullname = rawFullname.trim();
    const lastname = rawLastname.trim();
    const username = rawUsername.trim();
    const status = rawStatus.trim();

    if (!firstname || !fullname || !lastname || !username || !rawPassword) {
      return NextResponse.json(
        {
          error:
            'กรุณากรอกข้อมูลให้ครบถ้วน (firstname, fullname, lastname, username, password)',
        },
        { status: 400 }
      );
    }

    if (rawPassword.length < 8) {
      return NextResponse.json(
        { error: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' },
        { status: 400 }
      );
    }

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: 'ค่า status ไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const [existing] = await db.query(
      'SELECT id FROM tbl_users WHERE username = ? LIMIT 1',
      [username]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Username นี้ถูกใช้งานแล้ว' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const [result] = await db.query(
      `INSERT INTO tbl_users (firstname, fullname, lastname, username, password, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [firstname, fullname, lastname, username, hashedPassword, status]
    );

    return NextResponse.json(
      {
        status: 'ok',
        message: 'เพิ่มข้อมูลผู้ใช้สำเร็จ',
        id: result.insertId,
        data: {
          id: result.insertId,
          firstname,
          fullname,
          lastname,
          username,
          status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Database insert error:', err);

    if (err?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { error: 'ข้อมูลซ้ำในระบบ' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดภายในระบบฐานข้อมูล' },
      { status: 500 }
    );
  }
}