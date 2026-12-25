const form = document.querySelector("#chat-form");
const promptField = document.querySelector("#prompt");
const sendButton = document.querySelector("#send-button");
const conversation = document.querySelector("#conversation");
const messagesElement = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const modeLabel = document.querySelector("#mode-label");

const modelDetails = {
  all: { name: "Tcore", symbol: "✳", className: "all-icon" },
  openai: { name: "ChatGPT", symbol: "◉", className: "openai-icon" },
  gemini: { name: "Gemini", symbol: "✦", className: "gemini-icon" },
  claude: { name: "Claude", symbol: "✳", className: "claude-icon" },
};
const history = [];
let busy = false;

function selectedProvider() {
  return document.querySelector('input[name="provider"]:checked').value;
}

function createMessage(className) {
  const element = document.createElement("div");
  element.className = `message ${className}`;
  return element;
}

function addUserMessage(text) {
  const wrapper = createMessage("user-message");
  const bubble = document.createElement("div");
  bubble.className = "user-bubble";
  bubble.textContent = text;
  wrapper.append(bubble);
  messagesElement.append(wrapper);
}

function addThinking(provider) {
  const details = modelDetails[provider];
  const wrapper = createMessage("answer-message");
  const heading = document.createElement("div");
  heading.className = "answer-heading";
  const icon = document.createElement("span");
  icon.className = `model-icon ${details.className}`;
  icon.textContent = details.symbol;
  const name = document.createElement("span");
  name.textContent = details.name;
  heading.append(icon, name);
  const answer = document.createElement("div");
  answer.className = "answer-card";
  answer.innerHTML = '<span class="thinking">Fikrlayapti <i></i><i></i><i></i></span>';
  wrapper.append(heading, answer);
  messagesElement.append(wrapper);
  return { wrapper, answer };
}

function showResult(target, result) {
  target.answer.classList.toggle("error", Boolean(result.error));
  target.answer.textContent = result.error || result.answer;
}

function scrollToBottom() {
  conversation.scrollTop = conversation.scrollHeight;
}

document.querySelectorAll('input[name="provider"]').forEach((input) => {
  input.addEventListener("change", () => {
    document.querySelectorAll(".model-option").forEach((option) => {
      option.classList.toggle("selected", option.dataset.provider === selectedProvider());
    });
    modeLabel.textContent = selectedProvider() === "all" ? "Uchala model" : modelDetails[selectedProvider()].name;
  });
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    promptField.value = button.textContent.trim().replace(/^[^\p{L}\p{N}]+\s*/u, "");
    promptField.focus();
    promptField.dispatchEvent(new Event("input"));
  });
});

document.querySelector("#new-chat").addEventListener("click", () => {
  history.length = 0;
  messagesElement.replaceChildren();
  welcome.classList.remove("hidden");
  promptField.focus();
});

promptField.addEventListener("input", () => {
  promptField.style.height = "auto";
  promptField.style.height = `${Math.min(promptField.scrollHeight, 150)}px`;
});

promptField.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = promptField.value.trim();
  if (!text || busy) return;

  busy = true;
  sendButton.disabled = true;
  promptField.value = "";
  promptField.style.height = "auto";
  welcome.classList.add("hidden");
  addUserMessage(text);
  const provider = selectedProvider();
  const ids = provider === "all" ? ["openai", "gemini", "claude"] : [provider];
  const targets = ids.map((id) => ({ id, target: addThinking(id) }));
  scrollToBottom();

  while (history.length > 18) {
    history.shift();
    if (history[0]?.role === "assistant") history.shift();
  }
  const messages = [...history, { role: "user", content: text }];
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, messages }),
    });
    const data = await response.json();
    if (!response.ok && !Array.isArray(data.results)) {
      throw new Error(data.error || "So‘rov yuborilmadi.");
    }
    const results = new Map((data.results || []).map((result) => [result.id, result]));
    for (const { id, target } of targets) {
      showResult(target, results.get(id) || { error: "Javob olinmadi." });
    }
    const answers = targets
      .map(({ id }) => {
        const result = results.get(id);
        return result?.answer ? `${modelDetails[id].name}:\n${result.answer}` : "";
      })
      .filter(Boolean);
    history.push({ role: "user", content: text });
    if (answers.length) {
      history.push({ role: "assistant", content: answers.join("\n\n") });
      if (history.length > 20) history.splice(0, history.length - 20);
    }
  } catch (error) {
    for (const { target } of targets) showResult(target, { error: error.message });
  } finally {
    busy = false;
    sendButton.disabled = false;
    promptField.focus();
    scrollToBottom();
  }
});
