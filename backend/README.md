# backend API

## Run

```bash
npm install
npm run dev
```

## Base URL

`http://localhost:3001/api`

## Endpoints

### health

- `GET /health`

### tasks

- `GET /tasks?category=finance&status=todo`
- `POST /tasks`
- `PATCH /tasks/:id`
- `DELETE /tasks/:id`

Sample create:

```json
{
  "title": "Pay electricity bill",
  "category": "finance",
  "status": "todo",
  "priority": "high",
  "dueDate": "2026-03-28",
  "notes": "Do not miss deadline"
}
```

### finance

- `GET /finance/transactions`
- `POST /finance/transactions`
- `GET /finance/accounts`
- `POST /finance/sync` (mock auto sync)

### reminders

- `GET /reminders`
- `POST /reminders`

### stats

- `GET /stats/dashboard`

### voice / llm

- `POST /voice/parse`
- `POST /voice/execute`

Sample execute:

```json
{
  "text": "提醒我明天下午体检"
}
```

If `OPENAI_API_KEY` is configured, `llm` will try OpenAI parsing first; otherwise it falls back to rule-based parsing.
