import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { UserService } from "./application/UserService.js";
import { PostgresUserRepository } from "./infrastructure/repositories/PostgresUserRepository.js";
import { BcryptPasswordService } from "./infrastructure/services/BcryptPasswordService.js";
import { createAuthController } from "./interfaces/http/AuthController.js";
import { createUserController } from "./interfaces/http/UserController.js";

const app = new Hono().basePath("/api");



// CORS Middleware
app.use("/*", cors({
  origin: "*", // Allow all origins (change to specific domain in production)
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

// Dependency Injection
const userRepository = new PostgresUserRepository();
const passwordService = new BcryptPasswordService();
const userService = new UserService(userRepository, passwordService);

// Controllers
const authController = createAuthController(userService);
const userController = createUserController(userService);

// Routes
app.route("/auth", authController);
app.route("/users", userController);

app.get("/", (c) => {
  return c.json({ message: "Welcome to Hono API with Clean Architecture!" });
});

app.notFound((c) => {
  return c.json({ message: "Not Found" }, 404);
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ message: "Internal Server Error" }, 500);
});

serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  }
);
