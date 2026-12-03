import { Router } from "express";
import { loginSchema } from "../validators/auth.validators.js";
import { loginUser } from "../services/auth.service.js";

const router = Router();

router.post("/login", async (req, res) => {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid email or password format",
      errors: validation.error.issues,
    });
  }

  try {
    const result = await loginUser(
      validation.data.email,
      validation.data.password
    );

    if (!result) {
      return res.status(401).json({
        status: "error",
        message: "Invalid email or password",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    console.error("Login failed:", error);

    return res.status(500).json({
      status: "error",
      message: "An error occurred during login",
    });
  }
});

export default router;