const assert = require("node:assert/strict");
const test = require("node:test");
const { validateChatRequest } = require("../server");

test("accepts a valid Tcore request", () => {
  assert.doesNotThrow(() =>
    validateChatRequest({
      provider: "all",
      messages: [{ role: "user", content: "Salom" }],
    }),
  );
});

test("rejects unsupported providers and malformed messages", () => {
  assert.throws(
    () => validateChatRequest({ provider: "other", messages: [{ role: "user", content: "Salom" }] }),
    /provayderi noto‘g‘ri/,
  );
  assert.throws(
    () => validateChatRequest({ provider: "claude", messages: [{ role: "system", content: "Salom" }] }),
    /Xabar formati noto‘g‘ri/,
  );
});

test("enforces message count and length limits", () => {
  assert.throws(() => validateChatRequest({ provider: "openai", messages: [] }), /Xabarlar soni/);
  assert.throws(
    () =>
      validateChatRequest({
        provider: "gemini",
        messages: [{ role: "user", content: "x".repeat(4001) }],
      }),
    /Xabar formati noto‘g‘ri/,
  );
});

test("requires the final message to be from the user", () => {
  assert.throws(
    () =>
      validateChatRequest({
        provider: "openai",
        messages: [{ role: "assistant", content: "Oldingi javob" }],
      }),
    /Oxirgi xabar foydalanuvchidan/,
  );
});
