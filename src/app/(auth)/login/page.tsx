import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { User } from "@/modules/auth/user.model";
import { AuthForms } from "@/modules/auth/components/auth-forms";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const dbReady = isDatabaseConfigured();
  let hasUsers = true;

  if (dbReady) {
    try {
      await connectDB();
      const count = await User.countDocuments();
      hasUsers = count > 0;
    } catch {
      hasUsers = true;
    }
  }

  return (
    <AuthForms
      defaultTab={hasUsers ? "login" : "setup"}
      isDbConfigured={dbReady}
    />
  );
}
