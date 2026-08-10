const http = require("node:http");

const sendJson = (response, statusCode, body) => {
  response.writeHead(statusCode, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

http.createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const payload = body ? JSON.parse(body) : {};
    if (request.url.endsWith("/embeddings")) {
      const input = Array.isArray(payload.input) ? payload.input : [payload.input];
      return sendJson(response, 200, { data: input.map((_text, index) => ({ index, embedding: [1, 0, 0] })) });
    }
    if (request.url.endsWith("/responses")) {
      return sendJson(response, 200, {
        id: "mock-response",
        object: "response",
        output: [{ type: "message", content: [{ type: "output_text", text: "Resposta validada pelo provedor simulado." }] }]
      });
    }
    return sendJson(response, 404, { error: "not found" });
  });
}).listen(4010, "127.0.0.1");
