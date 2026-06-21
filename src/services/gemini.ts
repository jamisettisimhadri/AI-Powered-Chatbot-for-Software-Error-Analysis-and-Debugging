export interface ChatMessage {
  role: "user" | "assistant" | "system";
  text: string;
}

export async function sendMessage(message: string): Promise<string> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });
    if (!response.ok) {
      const err = await response.text();
      return `❌ Error: ${err}`;
    }
    const data = await response.json();
    return data.response;
  } catch (e) {
    return `❌ Network error: ${(e as Error).message}`;
  }
}
