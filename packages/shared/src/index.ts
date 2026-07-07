import { z } from "zod";

export const ROLES = ["WORKER", "ADMIN"] as const;
export const VERIFICATION_STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;
export const CREDENTIAL_TYPES = ["TESDA_NC", "CERTIFICATE", "DIPLOMA"] as const;

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const profileSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  bio: z.string().optional(),
  primarySkillCategory: z.string().optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const addSkillSchema = z
  .object({
    skillId: z.string().min(1),
    credentialType: z.enum(CREDENTIAL_TYPES),
    fileUrl: z.string().url().optional(),
    certNumber: z.string().optional(),
  })
  .refine((v) => (v.credentialType === "TESDA_NC" ? !!v.certNumber : !!v.fileUrl), {
    message: "TESDA_NC requires certNumber; CERTIFICATE/DIPLOMA require fileUrl",
  });
export type AddSkillInput = z.infer<typeof addSkillSchema>;

export const reviewSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED"]),
  reviewNote: z.string().optional(),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const directoryQuerySchema = z.object({
  q: z.string().optional(),
  skillCategory: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  verifiedOnly: z.union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")]).optional(),
});
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;
