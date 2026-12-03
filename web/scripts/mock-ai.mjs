// سرور آزمایشی هوش مصنوعی — برای محیط توسعه، پاسخ چت‌کامپلیشن می‌دهد.
//   node scripts/mock-ai.mjs 4111
import http from "node:http";

const port = Number(process.argv[2] || 4111);

http
  .createServer((req, res) => {
    if (req.method !== "POST") {
      res.writeHead(405).end();
      return;
    }
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      let tasks = [];
      try {
        const payload = JSON.parse(body);
        const userMessage = payload.messages?.find((message) => message.role === "user")?.content || "{}";
        tasks = JSON.parse(userMessage).tasks || [];
      } catch {
        // ignore
      }
      const items = tasks.map((task) => ({
        id: task.id,
        title: `${task.title} — نتیجه و شاهد تکمیل`
      }));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ items }) } }] }));
    });
  })
  .listen(port, "127.0.0.1", () => console.log(`mock ai on http://127.0.0.1:${port}/v1`));
