import { inngest } from "./client";
import { Agent, anthropic, createAgent, createTool,createNetwork,Tool } from "@inngest/agent-kit";
import { Sandbox } from '@e2b/code-interpreter';
import { getSandbox, getOrCreateSandbox, lastAssistantTextMessageContent } from "./utils";
import z from "zod";
import { PROMPT } from "@/prompts";
import  prisma  from "@/lib/db";


interface AgentState{
  sandboxId: string;
  summary: string;
  files: { [path: string] : string };
  jobId: string;
  status: "idle" | "running" | "completed" | "error";
}

export const codeAgentic = inngest.createFunction(
  { id: "codeAgent" },
  { event: "code-agent/run" },
  async ({ event, step }) => {
    const jobId = event.data.jobId;
    const sandboxid = await step.run("get-sandbox-id", async () => {
      const sandbox = await Sandbox.create("syntera-nextjs-fouad1");
      return sandbox.sandboxId;
    });

    const codeagent = createAgent<AgentState>({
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
                const sandbox = await getOrCreateSandbox(sandboxid);
                if (!sandbox) {
                  return "ERROR: Failed to get or create sandbox.";
                }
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
          handler: async ({ files }, { step }) => {
            return await step?.run("createORupdateFiles", async () => {
              try {
                const sandbox = await getOrCreateSandbox(sandboxid);
                if (!sandbox) {
                  return "ERROR: Failed to get or create sandbox.";
                }
                const updatedfiles = {};
                for (const file of files) {
                  await sandbox.files.write(file.path, file.content);
                  updatedfiles[file.path] = file.content;
                }
                return updatedfiles;
              } catch (e) {
                return "ERROR : " + e;
              }
            });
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
                const sandbox = await getOrCreateSandbox(sandboxid);
                if (!sandbox) {
                  return "ERROR: Failed to get or create sandbox.";
                }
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
        model: "claude-3-5-sonnet-20241022",
        defaultParameters: {
          temperature: 0.1,
          max_tokens: 8000,
        }
      }),
      lifecycle: {
        onResponse: async ({ result }, context) => {
          const lastAssistantMessageText =
            lastAssistantTextMessageContent(result);
          if (lastAssistantMessageText && context?.network) {
            if (lastAssistantMessageText.includes("<task_summary>")) {
              context.network.state.data.summary = lastAssistantMessageText;
            }
          }
          return result;
        }
      }
    });

    const network = createNetwork<AgentState>({
      name: "coding-agent-network",
      agents: [codeagent],
      maxIter: 15,
      state: {
        data: {
          files: {},
          summary: null
        }
      },
      router: async ({ network }) => {
        const summary = network.state.data.summary;
        if(summary){
          return;
        }
        else{
          return codeagent;
        }
      }
    })
    const result = await network.run(event.data.value);
    const isError = !result.state.data.summary || Object.keys(result.state.data.files || {}).length === 0;
    const sandboxurl = await step.run("get-sandbox-url", async () => {
      const sandbox = await getOrCreateSandbox(sandboxid);
      if (!sandbox) {
        throw new Error("Failed to get or create sandbox.");
      }
      const host = sandbox.getHost(3000);
      return `https://${host}`;
    });
    await step.run("save-result", async () => {
      if(isError){
        return await prisma.message.create({
          data: {
            content: "Failed to generate the sandbox. Please try again.",
            role : "ASSISTANT",
            type : "RESULT",
          },
        });
      }
      return await prisma.message.create({
        data: {
          content: result.state.data.summary,
          role : "ASSISTANT",
          type : "RESULT",
          fragment:{
            create:{
              sandbox: {
                create: {
                  url: sandboxurl,
                  title: "fragment",
                  files: result.state.data.files || {},
                  summary: result.state.data.summary || null,
                },
              },
            },
          }
        },
      });

    }); // Closing the save-result step

    const finalResult = { 
      url: sandboxurl,
      type: "fragment",
      files: result.state.data.files || {},
      summary: result.state.data.summary || null,
    };

    // Store the result if jobId is provided
    if (jobId) {
      await step.run("store-result", async () => {
        // In a real application, you would store this in a database
        // For now, we'll use a simple HTTP call to update the job status
        try {
          await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/job-result`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobId, result: finalResult })
          });
        } catch (error) {
          console.error('Failed to store job result:', error);
        }
      });
    }

    return finalResult;
  },
);