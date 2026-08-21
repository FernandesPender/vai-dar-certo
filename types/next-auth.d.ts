import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      slug: string;
      plan: "solo" | "equipe" | "ilimitado";
      subscriptionStatus: "active" | "past_due" | "canceled" | "trialing";
    } & DefaultSession["user"];
  }
}
