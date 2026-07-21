"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { addSkillSchema, type AddSkillInput, CREDENTIAL_TYPES } from "@mp/shared";
import { apiFetch } from "@/lib/api-client";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SkillOption { id: string; name: string; category: string }

const ROOT_ERROR_MESSAGE = "TESDA_NC requires a certificate number; CERTIFICATE/DIPLOMA require a file URL.";

export function AddSkillModal({ token, onAdded, onClose }: { token: string; onAdded: () => void; onClose: () => void }) {
  const [skills, setSkills] = useState<SkillOption[]>([]);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<AddSkillInput>({ resolver: zodResolver(addSkillSchema) });
  const credentialType = watch("credentialType");

  useEffect(() => { apiFetch<SkillOption[]>("/api/skills").then(setSkills).catch(() => setSkills([])); }, []);

  // Only one of certNumber/fileUrl is shown at a time based on credentialType.
  // Clear the hidden field's value whenever the type changes so a stale ""
  // from the previously-mounted input doesn't fail its own zod validation
  // (e.g. an empty fileUrl failing z.url()) and mask the intended refine error.
  useEffect(() => {
    if (credentialType === "TESDA_NC") setValue("fileUrl", undefined);
    else if (credentialType) setValue("certNumber", undefined);
  }, [credentialType, setValue]);

  async function onSubmit(values: AddSkillInput) {
    await apiFetch("/api/skills", { method: "POST", token, body: values });
    onAdded();
    onClose();
  }

  // addSkillSchema's `.refine` has no `path`, so zodResolver surfaces it at the
  // form root rather than on a specific field. Depending on the RHF/resolver
  // version this lands on `errors.root` or the empty-string key of `errors`.
  // Check both and always render the same helpful message when either fires.
  const rootError = errors.root ?? (errors as Record<string, { message?: string } | undefined>)[""];

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <h2 className="text-lg font-bold">Add a skill</h2>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div>
            <label htmlFor="skillId" className="block text-sm font-medium">Skill</label>
            <Select id="skillId" defaultValue="" {...register("skillId")}>
              <option value="" disabled>Select a skill</option>
              {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            {errors.skillId && <p className="mt-1 text-sm text-red-600">Please choose a skill.</p>}
          </div>
          <div>
            <label htmlFor="credentialType" className="block text-sm font-medium">Credential type</label>
            <Select id="credentialType" defaultValue="" {...register("credentialType")}>
              <option value="" disabled>Select a type</option>
              {CREDENTIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          {credentialType === "TESDA_NC" ? (
            <div>
              <label htmlFor="certNumber" className="block text-sm font-medium">Certificate number</label>
              <Input id="certNumber" {...register("certNumber")} />
            </div>
          ) : (
            <div>
              <label htmlFor="fileUrl" className="block text-sm font-medium">Certificate file URL</label>
              <Input id="fileUrl" type="url" placeholder="https://…" {...register("fileUrl")} />
            </div>
          )}
          {rootError && <p className="text-sm text-red-600">{rootError.message ?? ROOT_ERROR_MESSAGE}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>Submit for verification</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
