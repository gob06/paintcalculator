import type { Metadata } from "next";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md py-6">
      <h1 className="mb-4 text-center text-2xl font-extrabold">Admin login</h1>
      <LoginForm />
    </div>
  );
}
