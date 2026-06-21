import { z } from "zod";

export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
});

export const authTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});

export const authSessionSchema = authTokensSchema.extend({
  user: userSchema.optional(),
});

export const presignedUrlSchema = z.union([
  z.string().url(),
  z.object({ url: z.string().url() }).transform((value) => value.url),
]);
