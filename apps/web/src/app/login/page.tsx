"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { loginSchema, type LoginInput } from "@mp/shared";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth, type Session } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setApiError(null);
    try {
      const session = await apiFetch<Session>("/api/auth/login", { method: "POST", body: values });
      login(session);
      router.replace(session.role === "ADMIN" ? "/admin" : "/dashboard");
    } catch (e) {
      setApiError(e instanceof ApiError && e.message === "INVALID_CREDENTIALS" ? "Wrong email or password." : "Something went wrong. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold">Log in</h1>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium">Email</label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email && <p className="mt-1 text-sm text-red-600">Invalid email.</p>}
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">Password</label>
          <Input id="password" type="password" {...register("password")} />
          {errors.password && <p className="mt-1 text-sm text-red-600">Password is required.</p>}
        </div>
        {apiError && <p className="text-sm text-red-600">{apiError}</p>}
        <Button type="submit" disabled={isSubmitting} className="w-full">Log in</Button>
      </form>
    </div>
  );
}
