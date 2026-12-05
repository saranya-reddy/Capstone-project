import express from "express";
import { connect } from "mongoose";
import { config } from "dotenv";

// ============================================================================
// 1. EXISTING COMMUNITY FOOD RESCUE ROUTES
// ============================================================================
import { authRouter } from "./api/authenticationRoutes.js";
import { surplusLotRouter } from "./api/surplusLotRoutes.js";
import { needRouter } from "./api/needRoutes.js";
import { reservationRouter } from "./api/reservationRoutes.js";
import { volunteerAssignmentRouter } from "./api/volunteerAssignmentRoutes.js";
import { handoverRouter } from "./api/handoverRoutes.js";

// ============================================================================
// 2. NEW AI-POWERED FEATURE ROUTES (STEPS 1 - 6)
// ============================================================================
import { foodRescueKnowledgeRouter } from "./api/foodRescueKnowledgeRoutes.js";
import { foodGuidelineRouter } from "./api/foodGuidelineRoutes.js";
import { agentRouter } from "./api/agent.router.js";

// ============================================================================
// 3. MIDDLEWARES (AUTH, ROLE CHECKS & GLOBAL ERROR HANDLER)
// ============================================================================
import { verifyToken } from "./middlewares/tokenVerificationMiddleware.js";
import { allowedRoles } from "./middlewares/allowedRolesMiddleware.js";
import { globalErrorHandler } from "./middlewares/errorHandler.middleware.js";

config();

const app = express();

// ============================================================================
// BODY PARSER & URL-ENCODED MIDDLEWARES
// ============================================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================================
// CORE APPLICATION ROUTES
// ============================================================================
app.use("/api/auth", authRouter);
app.use("/api/surplus-lots", surplusLotRouter);
app.use("/api/needs", needRouter);
app.use("/api/reservations", reservationRouter);
app.use("/api/volunteer-assignments", volunteerAssignmentRouter);
app.use("/api/handovers", handoverRouter);

// ============================================================================
// AI-POWERED FEATURE ROUTES (ALL 6 STEPS INCLUDED)
// ============================================================================
// Step 1: Single-sentence semantic vector search for food rescue rules & notes
app.use("/api/knowledge", foodRescueKnowledgeRouter);

// Steps 2–5: Full guideline chunking, PDF/TXT upload RAG, conversational RAG, & Tool Calling
app.use("/api/guidelines", foodGuidelineRouter);

// Step 6: Autonomous Multi-Step Food Rescue Research & FDA Safety Agent
app.use("/api/agent", agentRouter);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Community Food Rescue API + AI Features are running",
  });
});

// ============================================================================
// DATABASE CONNECTION & SERVER STARTUP
// ============================================================================
async function connectDB() {
  try {
    await connect(process.env.DB_URL);
    console.log("Connected to MongoDB successfully");

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error("Error in DB connection:", err);
    process.exit(1);
  }
}

connectDB();

// ============================================================================
// GLOBAL ERROR HANDLING MIDDLEWARE
// ============================================================================
app.use(globalErrorHandler);