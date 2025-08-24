import { Sandbox } from '@e2b/code-interpreter'
import { AgentResult, TextMessage } from '@inngest/agent-kit'

export async function getSandbox(sandboxid: string) {
  try {
    const sandbox = await Sandbox.connect(sandboxid);
    return sandbox;
  } catch (error) {
    console.error(`Failed to connect to sandbox ${sandboxid}:`, error);
    return null;
  }
}

export async function getOrCreateSandbox(sandboxid: string, template: string = "syntera-nextjs-fouad1") {
  let sandbox = await getSandbox(sandboxid);
  if (!sandbox) {
    console.log(`Sandbox ${sandboxid} not found, creating new sandbox with template ${template}`);
    try {
      sandbox = await Sandbox.create(template);
      console.log(`Created new sandbox with ID: ${sandbox.sandboxId}`);
    } catch (error) {
      console.error(`Failed to create new sandbox:`, error);
      return null;
    }
  }
  return sandbox;
}

export function lastAssistantTextMessageContent(result: AgentResult) {
  const LastAssistantMessage = result.output.findLastIndex((message) => message.role === "assistant");
  const message = result.output[LastAssistantMessage] as
    | TextMessage
    | undefined;
  return message?.content
    ? typeof message.content === "string"
      ? message.content
      : message.content.map((c) => c.text).join("")
    : undefined;
}