
const todoForm = document.getElementById('todo-form');
const todoTitle = document.getElementById('todo-title');
const todoList = document.getElementById('todo-list');
const errorMessage = document.getElementById('error-message');

// エラーメッセージを表示
function showError(message) {
  errorMessage.textContent = message;
}

// TODO一覧を取得して表示
async function loadTodos() {
  try {
    const response = await fetch('/api/v1/todos');

    if (!response.ok) {
      throw new Error('TODO一覧を取得できませんでした');
    }

    const result = await response.json();

    todoList.replaceChildren();

    result.data.forEach((todo) => {
      const li = document.createElement('li');
      li.className = 'todo-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = todo.completed;

      checkbox.addEventListener('change', () => {
        updateTodo(todo.id, checkbox.checked);
      });

      const title = document.createElement('span');
      title.className = 'todo-title';
      title.textContent = todo.title;

      if (todo.completed) {
        title.classList.add('completed');
      }

      const deleteButton = document.createElement('button');
      deleteButton.textContent = '削除';
      deleteButton.className = 'delete-button';

      deleteButton.addEventListener('click', () => {
        removeTodo(todo.id);
      });

      li.append(checkbox, title, deleteButton);
      todoList.appendChild(li);
    });

    showError('');
  } catch (error) {
    console.error(error);
    showError('TODO一覧の読み込みに失敗しました');
  }
}

// TODOを追加
todoForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = todoTitle.value.trim();

  if (!title || title.length > 100) {
    showError('タイトルは1文字以上100文字以内で入力してください');
    return;
  }

  try {
    const response = await fetch('/api/v1/todos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    });

    if (!response.ok) {
      throw new Error('TODOを追加できませんでした');
    }

    todoTitle.value = '';
    await loadTodos();
  } catch (error) {
    console.error(error);
    showError('TODOの追加に失敗しました');
  }
});

// TODOの完了状態を更新
async function updateTodo(id, completed) {
  try {
    const response = await fetch(`/api/v1/todos/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ completed }),
    });

    if (!response.ok) {
      throw new Error('TODOを更新できませんでした');
    }

    await loadTodos();
  } catch (error) {
    console.error(error);
    showError('TODOの更新に失敗しました');
    await loadTodos();
  }
}

// TODOを削除
async function removeTodo(id) {
  try {
    const response = await fetch(`/api/v1/todos/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('TODOを削除できませんでした');
    }

    await loadTodos();
  } catch (error) {
    console.error(error);
    showError('TODOの削除に失敗しました');
  }
}

// ページを開いたときに一覧を読み込む
loadTodos();
