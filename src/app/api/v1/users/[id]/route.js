import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { ok, fail } from "@/lib/response";
import { validateUser } from "@/lib/validate";

const FIELDS =
  "id, firstname, lastname, fullname, username, status, created_at, updated_at";

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function findUser(id) {
  const [rows] = await pool.query(
    `SELECT ${FIELDS} FROM tbl_users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

// GET /api/v1/users/:id
export async function GET(_request, context) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return fail("รหัสผู้ใช้ไม่ถูกต้อง", 400);

  try {
    const user = await findUser(id);
    if (!user) return fail("ไม่พบข้อมูลผู้ใช้", 404);
    return ok(user, "ดึงข้อมูลผู้ใช้สำเร็จ", 200);
  } catch (err) {
    console.error(err);
    return fail("เกิดข้อผิดพลาดในระบบ", 500);
  }
}

// PUT / PATCH /api/v1/users/:id
async function updateUser(request, context) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return fail("รหัสผู้ใช้ไม่ถูกต้อง", 400);

  const body = await request.json().catch(() => ({}));
  const current = await findUser(id);
  if (!current) return fail("ไม่พบข้อมูลผู้ใช้", 404);

  const merged = {
    firstname: body.firstname ?? current.firstname,
    lastname: body.lastname ?? current.lastname,
    username: body.username ?? current.username,
    password: body.password,
    status: body.status ?? current.status,
  };

  const error = validateUser(merged, false);
  if (error) return fail(error, 400);

  try {
    const sets = [
      "firstname = ?",
      "lastname = ?",
      "username = ?",
      "status = ?",
    ];
    const params = [
      merged.firstname.trim(),
      merged.lastname.trim(),
      merged.username.trim(),
      merged.status,
    ];

    if (body.password) {
      const hash = await bcrypt.hash(body.password, 10);
      sets.push("password = ?");
      params.push(hash);
    }

    params.push(id);
    await pool.query(
      `UPDATE tbl_users SET ${sets.join(", ")} WHERE id = ?`,
      params
    );

    const updated = await findUser(id);
    return ok(updated, "แก้ไขข้อมูลผู้ใช้สำเร็จ", 200);
  } catch (err) {
    if (err?.code === "ER_DUP_ENTRY") {
      return fail("username นี้มีอยู่แล้ว", 409);
    }
    console.error(err);
    return fail("เกิดข้อผิดพลาดในระบบ", 500);
  }
}

export async function PUT(request, context) {
  return updateUser(request, context);
}

export async function PATCH(request, context) {
  return updateUser(request, context);
}

// DELETE /api/v1/users/:id
export async function DELETE(_request, context) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return fail("รหัสผู้ใช้ไม่ถูกต้อง", 400);

  try {
    const [result] = await pool.query("DELETE FROM tbl_users WHERE id = ?", [
      id,
    ]);
    if (result.affectedRows === 0) return fail("ไม่พบข้อมูลผู้ใช้", 404);
    return ok({ id }, "ลบข้อมูลผู้ใช้สำเร็จ", 200);
  } catch (err) {
    console.error(err);
    return fail("เกิดข้อผิดพลาดในระบบ", 500);
  }
}
