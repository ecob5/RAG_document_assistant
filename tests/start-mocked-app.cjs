process.env.OPENAI_API_KEY = "mock-key";
process.env.OPENAI_BASE_URL = "http://127.0.0.1:4010/v1";
process.env.PORT = "4011";

require("../dist/server.js");
