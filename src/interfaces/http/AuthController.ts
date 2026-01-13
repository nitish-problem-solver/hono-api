import { Hono } from "hono";
import { UserService } from "../../application/UserService.js";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { sign } from "hono/jwt";
import { setCookie, deleteCookie } from "hono/cookie";

export const createAuthController = (userService: UserService) => {
  const app = new Hono();

  const registerSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
  });

  app.post("/register", zValidator("json", registerSchema), async (c) => {
    const { name, email, password } = c.req.valid("json");
    try {
      const user = await userService.register(name, email, password);
      const { passwordHash, ...userWithoutPassword } = user;
      return c.json(userWithoutPassword, 201);
    } catch (err) {
      if (err instanceof Error && err.message === "User already exists") {
        return c.json({ message: err.message }, 400);
      }
      return c.json({ message: "Internal Server Error" }, 500);
    }
  });

  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
  });

  app.post("/login", zValidator("json", loginSchema), async (c) => {
    const { email, password } = c.req.valid("json");
    const user = await userService.login(email, password);
    if (!user) {
      return c.json({ message: "Invalid credentials" }, 401);
    }
    
    const payload = {
      sub: user.id,
      email: user.email,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24, // 24 hours
    };
    const secret = process.env.JWT_SECRET || "mySecretKey";
    const token = await sign(payload, secret);

    // Set HttpOnly Cookie
    setCookie(c, "auth_token", token, {
      httpOnly: true,
      secure: true, // Recommended for production
      sameSite: "Strict",
      maxAge: 60 * 60 * 24, // 24 hours
    });

    return c.json({ message: "Login successful",token });
  });

  app.post("/logout", (c) => {
    deleteCookie(c, "auth_token");
    return c.json({ message: "Logout successful" });
  });

  return app;
};
