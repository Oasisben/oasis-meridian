
import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";
import { createUserSchema } from "../validators/user.validator.js";
import { createSalesRep } from "../services/user.service.js";

const router = Router();

// Create a sales representative account
router.post("/", authenticate, authorize("ADMIN"), async (req, res) => {
  const validation = createUserSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      status: "error",
      message: "Invalid user information",
      errors: validation.error.issues,
    });
  }

  try {
    const user = await createSalesRep(
      validation.data.name,
      validation.data.email,
      validation.data.password
    );

    return res.status(201).json({
      status: "success",
      message: "Sales representative created successfully",
      data: user,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        status: "error",
        message: "A user with this email already exists",
      });
    }

    console.error("Failed to create sales representative:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to create sales representative",
    });
  }
});

export default router;
