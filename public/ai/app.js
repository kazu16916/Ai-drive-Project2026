
const form = document.getElementById("question-form");
const promptInput = document.getElementById("prompt");
const submitButton = document.getElementById("submit-button");
const message = document.getElementById("message");
const historyContainer = document.getElementById("history");

// メッセージ表示
function showMessage(text) {
  message.textContent = text;
}

// 履歴を画面に表示
function renderHistory(items) {
  historyContainer.replaceChildren();

  if (items.length === 0) {
    historyContainer.textContent = "質問履歴はありません";
    return;
  }

  for (const item of items) {
    const div = document.createElement("div");
    div.className = "history-item";

    const date = document.createElement("p");
    date.className = "date";
    date.textContent = new Date(item.createdAt).toLocaleString("ja-JP");

    const question = document.createElement("p");
    question.className = "question";
    question.textContent = `質問：${item.prompt}`;

    const answer = document.createElement("p");
    answer.className = "answer";
    answer.textContent = `回答：${item.response}`;

    div.append(date, question, answer);
    historyContainer.appendChild(div);
  }
}

// 最新20件の履歴を取得
async function loadHistory() {
  try {
    const response = await fetch("/api/ai/history");
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "履歴の取得に失敗しました");
    }

    renderHistory(data.items);
  } catch (error) {
    historyContainer.textContent =
      error.message || "履歴を取得できませんでした";
  }
}

// 質問を送信
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const prompt = promptInput.value.trim();

  if (!prompt || [...prompt].length > 2000) {
    showMessage("質問は1〜2000文字で入力してください");
    return;
  }

  submitButton.disabled = true;
  showMessage("AIが回答を生成しています...");

  try {
    const response = await fetch("/api/ai/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "質問に失敗しました");
    }

    promptInput.value = "";
    showMessage("");
    await loadHistory();
  } catch (error) {
    showMessage(error.message || "通信エラーが発生しました");
  } finally {
    submitButton.disabled = false;
  }
});

// ページを開いたときに履歴を取得
loadHistory();
