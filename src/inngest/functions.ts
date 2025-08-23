import { inngest } from "./client";
import { Agent, anthropic, createAgent, createTool,createNetwork } from "@inngest/agent-kit";
import { Sandbox } from '@e2b/code-interpreter';
import { getSandbox } from "./utils";
import z from "zod";
import { PROMPT } from "@/prompts";

export const helloWorld = inngest.createFunction(
  { id: "hello-world" },
  { event: "app/hello.world" },
  async ({ event, step }) => {
    const sandboxid = await step.run("get-sandbox-id", async () => {
      const sandbox = await Sandbox.create("syntera-nextjs-fouad1");
      return sandbox.sandboxId;
    });

    await step.sleep("wait-a-moment", "5s");

    const codeagent = createAgent({
      name: "code-agent",
      description: "an expert coding agent",
      system: PROMPT,
      tools: [
        createTool({
          name: "terminal",
          description: "use the terminal to run commands",
          parameters: z.object({
            command: z.string(),
          }),
          handler: async ({ command }, { step }) => {
            return await step?.run("terminal", async () => {
              const buffers = { stdout: "", stderr: "" };
              try {
                const sandbox = await getSandbox(sandboxid);
                const result = await sandbox.commands.run(command, {
                  onStdout: (data: string) => {
                    buffers.stdout += data;
                  },
                  onStderr: (data: string) => {
                    buffers.stderr += data;
                  }
                });
                return result.stdout;
              } catch (e) {
                console.error(
                  `command failed: ${e} \n stdout: ${buffers.stdout} \n stderr: ${buffers.stderr}`,
                );
                return `command failed: ${e} \n stdout: ${buffers.stdout} \n stderr: ${buffers.stderr}`;
              }
            });
          },
        }),
        createTool({
          name: "createORupdateFiles",
          description: "create or update files in the sandbox",
          parameters: z.object({
            files: z.array(
              z.object({
                path: z.string(),
                content: z.string(),
              }),
            ),
          }),
          handler: async ({ files }, { step, network }) => {
            const newfile = await step?.run("createORupdateFiles", async () => {
              try {
                const updatedfiles = network.state.data.files || {};
                const sandbox = await getSandbox(sandboxid);
                for (const file of files) {
                  await sandbox.files.write(file.path, file.content);
                  updatedfiles[file.path] = file.content;
                }
                return updatedfiles;
              } catch (e) {
                return "ERROR : " + e;
              }
            });
            if (typeof newfile === "object") {
              network.state.data.files = newfile;
            }
          },
        }),
        createTool({
          name: "readFiles",
          description: "read files from the sandbox",
          parameters: z.object({
            files: z.array(z.string()),
          }),
          handler: async ({ files }, { step }) => {
            return await step?.run("readFiles", async () => {
              try {
                const sandbox = await getSandbox(sandboxid);
                const contents = [];
                for (const file of files) {
                  const content = await sandbox.files.read(file);
                  contents.push({ path: file, content: content });
                }
                return JSON.stringify(contents);
              } catch (e) {
                return "ERROR : " + e;
              }
            });
          },
        }),
      ],
      model: anthropic({
        model: "claude-3-5-sonnet-latest",
        defaultParameters: {
          temperature: 0.1
        }
      }),
      lifecycle: {
        onResponse: async ({ result }, { network }) => {
          const lastAssistantMessageText =
            lastAssistantTextMessageContent(result);
          if (lastAssistantMessageText && network) {
            if (lastAssistantMessageText.includes("<task_summary>")) {
              network.state.data.summary = lastAssistantMessageText;
            }
          }
          return result;
        }
      }
    });

    const network = createNetwork({
      name = "coding-agent-network",
      agents = [code-agent],
      maxIter = 15,
      router = async ({ network }) => {
        const summary = network.state.data.summary;
        if(summary){
          return;
        }
        else{
          return code-agent;
        }
      }
    })
    const result = await network.run(event.data.value);
    const sandboxurl = await step.run("get-sandbox-url", async () => {
      const sandbox = await getSandbox(sandboxid);
      const host = sandbox.getHost(3000);
      return `https://${host}`;
    });

    return { url: sandboxurl,
      type : fragment,
      files : result.state.data.files,
      summary : result.state.data.summary,
     };
  },
);