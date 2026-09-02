import { Paddle, Environment } from "@paddle/paddle-node-sdk";

const apiKey = process.env.PADDLE_API_KEY;

export const paddle = apiKey
  ? new Paddle(apiKey, {
      environment:
        process.env.NEXT_PUBLIC_PADDLE_ENV === "production"
          ? Environment.production
          : Environment.sandbox,
    })
  : null;

export function requirePaddle() {
  if (!paddle) {
    throw new Error("PADDLE_API_KEY nuk është vendosur. Shto atë te .env për të aktivizuar faturimin.");
  }
  return paddle;
}
