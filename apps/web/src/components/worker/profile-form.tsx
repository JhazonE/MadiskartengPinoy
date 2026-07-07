"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, type ProfileInput } from "@mp/shared";
import { apiFetch } from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ProfileForm({ initial, token, onSaved }: { initial: ProfileInput; token: string; onSaved: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: initial });

  async function onSubmit(values: ProfileInput) {
    await apiFetch("/api/profile", { method: "PUT", token, body: values });
    onSaved();
  }

  const field = (name: keyof ProfileInput, label: string) => (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">{label}</label>
      <Input id={name} {...register(name)} />
      {name === "fullName" && errors.fullName && <p className="mt-1 text-sm text-red-600">Full name is required.</p>}
    </div>
  );

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {field("fullName", "Full name")}
      {field("primarySkillCategory", "Primary skill category")}
      {field("phone", "Phone")}
      {field("region", "Region")}
      {field("city", "City")}
      <div>
        <label htmlFor="bio" className="block text-sm font-medium">Bio</label>
        <textarea id="bio" {...register("bio")} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand" rows={3} />
      </div>
      <Button type="submit" disabled={isSubmitting}>Save profile</Button>
    </form>
  );
}
