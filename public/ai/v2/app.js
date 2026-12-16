
const API_URL = "/api/ai/v2/conversations";

const conversationList = document.getElementById("conversationList");
const conversationTitle = document.getElementById("conversationTitle");
const messages = document.getElementById("messages");
const questionForm = document.getElementById("questionForm");
const promptInput = document.getElementById("prompt");
const sendButton = document.getElementById("sendButton");
const newConversationButton = document.getElementById("newConversation");
const statusElement = document.getElementById("status");

let conversations = [];
let currentConversationId = null;
let isLoading = false;
let selectionVersion = 0;

// エラーメッセージなどを表示
function setStatus(message) {
  statusElement.textContent = message;
}

// APIと通信
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "通信に失敗しました");
  }

  return data;
}

// 送信中の操作を制御
function updateControls() {
  promptInput.disabled = isLoading || !currentConversationId;
  sendButton.disabled = isLoading || !currentConversationId;
  newConversationButton.disabled = isLoading;

  conversationList.querySelectorAll("button").forEach((button) => {
    button.disabled = isLoading;
  });
}

// 会話一覧を表示
function renderConversations() {
  conversationList.replaceChildren();

  for (const conversation of conversations) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "conversation";
    button.textContent = conversation.title;

    if (conversation.id === currentConversationId) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      selectConversation(conversation.id);
    });

    conversationList.appendChild(button);
  }

  updateControls();
}

// メッセージを画面に追加
function appendMessage(text, role) {
  const element = document.createElement("div");
  element.className = `message ${role}`;
  element.textContent = text;
  messages.appendChild(element);

  messages.scrollTop = messages.scrollHeight;
}

// 会話を選択して履歴を読み込む
async function selectConversation(id) {
  if (isLoading) return;

  const version = ++selectionVersion;
  currentConversationId = id;

  localStorage.setItem("aiV2ConversationId", id);

  const conversation = conversations.find((item) => item.id === id);

  conversationTitle.textContent = conversation
    ? conversation.title
    : "会話";

  messages.replaceChildren();
  setStatus("");
  renderConversations();

  try {
    const data = await apiRequest(`${API_URL}/${id}/turns`);

    if (version !== selectionVersion) return;

    for (const turn of data.items) {
      appendMessage(turn.prompt, "user");
      appendMessage(turn.responseText, "assistant");
    }
  } catch (error) {
    if (version === selectionVersion) {
      setStatus(error.message);
    }
  }
}

// 会話一覧を読み込む
async function loadConversations() {
  try {
    const data = await apiRequest(API_URL);
    conversations = data.items;

    const savedId = localStorage.getItem("aiV2ConversationId");

    const selected = conversations.find(
      (item) => item.id === savedId
    );

    renderConversations();

    if (selected) {
      await selectConversation(selected.id);
    } else if (conversations.length > 0) {
      await selectConversation(conversations[0].id);
    } else {
      updateControls();
    }
  } catch (error) {
    setStatus(error.message);
  }
}

// 新しい会話を作成
newConversationButton.addEventListener("click", async () => {
  if (isLoading) return;

  const title = window.prompt("新しい会話名を入力してください");

  if (title === null) return;

  const trimmedTitle = title.trim();

  if (!trimmedTitle || [...trimmedTitle].length > 50) {
    setStatus("会話名は1〜50文字で入力してください");
    return;
  }

  isLoading = true;
  updateControls();
  setStatus("");

  try {
    const data = await apiRequest(API_URL, {
      method: "POST",
      body: JSON.stringify({ title: trimmedTitle }),
    });

    conversations.unshift(data.item);
    isLoading = false;

    await selectConversation(data.item.id);
  } catch (error) {
    setStatus(error.message);
  } finally {
    isLoading = false;
    updateControls();
  }
});

// AIに質問
questionForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (isLoading || !currentConversationId) return;

  const prompt = promptInput.value.trim();

  if (!prompt || [...prompt].length > 2000) {
    setStatus("質問は1〜2000文字で入力してください");
    return;
  }

  isLoading = true;
  updateControls();
  setStatus("AIが回答を生成しています...");

  const conversationId = currentConversationId;

  try {
    const data = await apiRequest(
      `${API_URL}/${conversationId}/turns`,
      {
        method: "POST",
        body: JSON.stringify({ prompt }),
      }
    );

    appendMessage(data.item.prompt, "user");
    appendMessage(data.item.responseText, "assistant");

    promptInput.value = "";
    setStatus("");
  } catch (error) {
    setStatus(error.message);
  } finally {
    isLoading = false;
    updateControls();
  }
});

// 初期表示
updateControls();
loadConversations();
