import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { codeAgentic } from "../../../inngest/functions";

// Create the serve handler with proper configuration
const handler = serve({
  client: inngest,
  functions: [
    codeAgentic,
  ],
  // Add proper error handling for JSON parsing issues
  onError: (error) => {
    console.error("Inngest error:", error);
  },
});

export const { GET, POST, PUT } = handler;