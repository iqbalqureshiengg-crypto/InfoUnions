/**
 * Creates (or promotes) an InfoUnions administrator.
 *
 *   npm run create-admin -- you@company.com "Your Name" "a-strong-password"
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local.
 */
import { createClient } from "@supabase/supabase-js";

const [email, fullName, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run create-admin -- email@example.com "Full Name" "password (12+ characters)"');
  process.exit(1);
}
if (password.length < 12) {
  console.error("Please use a password with at least 12 characters.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

let userId: string | undefined;
const created = await supabase.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
if (created.error) {
  const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
  if (!userId) {
    console.error("Could not create user:", created.error.message);
    process.exit(1);
  }
  console.log("User already exists, granting admin role.");
} else {
  userId = created.data.user.id;
}
const { error } = await supabase.from("admin_users").upsert({ id: userId, email: email.toLowerCase(), full_name: fullName || null, role: "admin", is_active: true });
if (error) {
  console.error("Could not save admin role:", error.message);
  process.exit(1);
}
console.log(`✓ ${email} is now an InfoUnions administrator. Sign in at /admin/login`);
