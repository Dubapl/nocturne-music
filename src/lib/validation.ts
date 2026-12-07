import { z } from "zod";

const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(200, "That password is too long.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "What should we call you?").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(280).nullable().optional(),
  accent: z.enum(["sage", "amber", "indigo", "rose"]).optional(),
});

export const playlistCreateSchema = z.object({
  name: z.string().trim().min(1, "Give your playlist a name.").max(80),
  description: z.string().trim().max(300).optional().default(""),
});

export const playlistUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(300).optional(),
    isPublic: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Nothing to update.",
  });

export const playlistTrackSchema = z.object({
  trackId: z.string().uuid(),
  position: z.number().int().min(0).optional(),
});

export const playlistReorderSchema = z.object({
  trackIds: z.array(z.string().uuid()).min(1).max(300),
});

export const likeSchema = z.object({
  trackId: z.string().uuid(),
});

export const historySchema = z.object({
  trackId: z.string().uuid(),
  source: z.enum(["player", "album", "playlist", "artist", "search", "home", "library", "upload"]).default("player"),
});

export const uploadMetaSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  artistName: z.string().trim().min(1).max(120).optional(),
  albumTitle: z.string().trim().max(120).optional(),
  genre: z.string().trim().max(40).optional(),
  mood: z.string().trim().max(40).optional(),
  lyrics: z.string().max(8000).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PlaylistCreateInput = z.infer<typeof playlistCreateSchema>;
