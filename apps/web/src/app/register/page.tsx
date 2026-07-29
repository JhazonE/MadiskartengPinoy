"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { registerSchema, type RegisterInput } from "@mp/shared";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useAuth, type Session } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterInput) {
    setApiError(null);
    try {
      const res = await apiFetch<{ token: string; userId: string }>("/api/auth/register", { method: "POST", body: values });
      login({ ...res, role: "WORKER" } as Session);
      router.replace("/dashboard");
    } catch (e) {
      setApiError(e instanceof ApiError && e.message === "EMAIL_TAKEN" ? "That email is already registered." : "Something went wrong. Please try again.");
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold">Create your worker account</h1>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium">Full name</label>
          <Input id="fullName" {...register("fullName")} />
          {errors.fullName && <p className="mt-1 text-sm text-red-600">Full name is required.</p>}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium">Email</label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email && <p className="mt-1 text-sm text-red-600">Invalid email.</p>}
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">Password</label>
          <Input id="password" type="password" {...register("password")} />
          {errors.password && <p className="mt-1 text-sm text-red-600">At least 8 characters.</p>}
        </div>
        {apiError && <p className="text-sm text-red-600">{apiError}</p>}
        <Button type="submit" disabled={isSubmitting} className="w-full">Create account</Button>
      </form>
    </div>
  );
}
