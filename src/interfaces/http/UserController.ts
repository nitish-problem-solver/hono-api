import { Hono } from "hono";
import { UserService } from "../../application/UserService.js";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { jwt } from "hono/jwt";
import { getCookie } from "hono/cookie";

export const createUserController = (userService: UserService) => {
  const app = new Hono();
  
  // Protect all user routes using Cookie
  const secret = process.env.JWT_SECRET || "mySecretKey";
  app.use("/*", async (c, next) => {
    const token = getCookie(c, "auth_token");
    if (!token) {
        return c.json({ message: "Unauthorized" }, 401);
    }
    return jwt({ secret, cookie: "auth_token" })(c, next);
  });

  // Get all users
  app.get("/", async (c) => {
    const users = await userService.getAllUsers();
    // sanitize
    const cleanUsers = users.map(({ passwordHash, ...u }) => u);
    return c.json(cleanUsers);
  });

  // Get user by ID
  app.get("/:id", async (c) => {
    const id = c.req.param("id");
    const user = await userService.getUserById(id);
    if (!user) return c.json({ message: "User not found" }, 404);
    const { passwordHash, ...cleanUser } = user;
    return c.json(cleanUser);
  });

  // Update user
  const updateSchema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
  });

  app.put("/:id", zValidator("json", updateSchema), async (c) => {
    const id = c.req.param("id");
    const data = c.req.valid("json");
    const updatedUser = await userService.updateUser(id, data);
    if (!updatedUser) return c.json({ message: "User not found" }, 404);
    const { passwordHash, ...cleanUser } = updatedUser;
    return c.json(cleanUser);
  });

  // Delete user
  app.delete("/:id", async (c) => {
    const id = c.req.param("id");
    const deleted = await userService.deleteUser(id);
    if (!deleted) return c.json({ message: "User not found" }, 404);
    return c.json({ message: "User deleted" });
  });

  return app;
};
