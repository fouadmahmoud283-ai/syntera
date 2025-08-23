import { Sandbox } from '@e2b/code-interpreter'

export async function getSandbox(sandboxid: string) {
  const sandbox = await Sandbox.connect(sandboxid);
  return sandbox;
}

export function lastAssistantTextMessageContent(result: AgentResult) {
  const LastAssistantMessage = result.output.findLastindex((message) => message.role === "assistant");
  const message = result.output[LastAssistantMessage] as
    | TextMessage
    | undefined;
  return message?.content
    ? typeof message.content === "string"
      ? message.content
      : message.content.map((c) => c.text).join("")
    : undefined;
}