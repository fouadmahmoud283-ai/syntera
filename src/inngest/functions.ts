import { inngest } from "./client";
import { Agent,anthropic, createAgent } from "@inngest/agent-kit";

export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "app/hello.world" },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "5s");
    const codeagent = createAgent({
        name: "code-agent",
        system: "You are an expert Nextjs developer.  You write readiable and maintable code. you write simple nextjs& react sinppest ",
        model: anthropic({
          model: "claude-3-5-sonnet-latest",
          defaultParameters: {
            temperature: 0.7,
            max_tokens: 1000
          }
        })
      });
    const summary =await codeagent.run(`write the following sinnpet: ${event.data.value}`);
    console.log(summary);
    return {summary};
  },
);