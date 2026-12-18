export const topics = ["General question", "Existing estimate", "Privacy request", "Accessibility"] as const;
export type IncomingMessage = {
  id: number;
  topic: (typeof topics)[number];
  email: string;
  body: string;
  created_at: string;
  resolved: boolean;
};
