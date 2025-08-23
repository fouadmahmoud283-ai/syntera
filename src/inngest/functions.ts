import { inngest } from "./client";
import { Agent,anthropic, createAgent } from "@inngest/agent-kit";
import { Sandbox } from '@e2b/code-interpreter';
import { getSandbox } from "./utils";
export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "app/hello.world" },
  async ({ event, step }) => {
    const sandboxid = await step.run("get-sandbox-id",async () => {
        const sandbox = await Sandbox.create("syntera-nextjs-fouad1");
        return sandbox.sandboxId;
    })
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
    const sandboxurl = await step.run("get-sandbox-url",async () => {
        const sandbox = await getSandbox(sandboxid);
        const host = sandbox.getHost(3000);
        return `https://${host}`
    })
    return {summary,sandboxurl};
  },
);