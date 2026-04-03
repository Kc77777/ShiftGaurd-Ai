import { z } from "zod";

export const managerCreateShiftSchema = z.object({
  client: z.string().min(2, "Client is required."),
  worker: z.string().optional(),
  time: z.string().min(5, "Time range is required."),
  location: z.string().min(4, "Location is required."),
  instructions: z.string().optional(),
});

export const managerEditShiftSchema = z.object({
  client: z.string().min(2, "Client is required."),
  worker: z.string().min(2, "Worker is required."),
  time: z.string().min(5, "Updated time is required."),
  urgent: z.string().refine((v) => v === "YES" || v === "NO", "Urgent must be YES or NO."),
});

export const managerMessageSchema = z.object({
  recipients: z.string().min(2, "Recipient group is required."),
  message: z.string().min(10, "Message must be at least 10 characters."),
});

export type ManagerCreateShiftInput = z.infer<typeof managerCreateShiftSchema>;
export type ManagerEditShiftInput = z.infer<typeof managerEditShiftSchema>;
export type ManagerMessageInput = z.infer<typeof managerMessageSchema>;
