
CREATE TABLE IF NOT EXISTS ai_qa_logs (
    id BIGSERIAL PRIMARY KEY,
    prompt TEXT NOT NULL,
    response_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_qa_logs_created
ON ai_qa_logs (created_at DESC, id DESC);
