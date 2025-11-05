import os
from typing import Dict, Any
from flask import Flask, request, jsonify
from flask_cors import CORS


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    openai_api_key = os.getenv("OPENAI_API_KEY", "").strip()
    use_openai = bool(openai_api_key)

    if use_openai:
        try:
            from openai import OpenAI  # type: ignore
            client = OpenAI(api_key=openai_api_key)
        except Exception as e:
            client = None
            use_openai = False

    def run_llm(messages: Any) -> str:
        if use_openai and client is not None:
            try:
                resp = client.chat.completions.create(
                    model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                    messages=messages,
                    temperature=0.3,
                    max_tokens=400,
                )
                return (resp.choices[0].message.content or "").strip()
            except Exception as e:
                # Fallback gracefully
                pass
        # Simple fallback bot
        last_user = ""
        for m in reversed(messages):
            if m.get("role") == "user":
                last_user = m.get("content", "")
                break
        if not last_user:
            return "Hi! How can I help you today?"
        if any(k in last_user.lower() for k in ["hello", "hi", "hey"]):
            return "Hello! I'm your StudyHub assistant. What would you like to do?"
        return f"You said: {last_user}. (LLM fallback is active. Set OPENAI_API_KEY to enable AI responses.)"

    @app.post("/api/chat")
    def chat() -> Any:
        data: Dict[str, Any] = request.get_json(silent=True) or {}
        user_message: str = (data.get("message") or "").strip()
        history = data.get("history") or []
        if not isinstance(history, list):
            history = []

        messages = [{"role": "system", "content": "You are StudyHub's helpful assistant. Be concise and friendly."}]
        messages.extend([m for m in history if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str)])
        if user_message:
            messages.append({"role": "user", "content": user_message})

        answer = run_llm(messages)
        return jsonify({
            "reply": answer,
        })

    @app.get("/api/health")
    def health() -> Any:
        return jsonify({"ok": True})

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "8000")), debug=True)


