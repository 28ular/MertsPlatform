import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  askAssistant,
  createAssistantChat,
  getAssistantChats,
  getAssistantMessages,
} from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import cls from "./academy.module.scss";

export function AssistantPage() {
  const queryClient = useQueryClient();
  const chatsQ = useQuery({ queryKey: ["assistant-chats"], queryFn: getAssistantChats });
  const [activeId, setActiveId] = useState(null);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);

  const chats = chatsQ.data || [];
  useEffect(() => {
    if (!activeId && chats.length > 0) setActiveId(chats[0].id);
  }, [activeId, chats]);

  const msgsQ = useQuery({
    queryKey: ["assistant-messages", activeId],
    queryFn: () => getAssistantMessages(activeId),
    enabled: Boolean(activeId),
  });

  if (chatsQ.isPending) return <Loader />;

  async function handleNewChat() {
    try {
      const created = await createAssistantChat("Новый диалог");
      await queryClient.invalidateQueries({ queryKey: ["assistant-chats"] });
      setActiveId(created.id);
    } catch {
      toast.error("Не удалось создать диалог");
    }
  }

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim() || sending) return;
    setSending(true);
    try {
      let targetId = activeId;
      if (!targetId) {
        const created = await createAssistantChat(question.trim().slice(0, 40));
        targetId = created.id;
        setActiveId(targetId);
        await queryClient.invalidateQueries({ queryKey: ["assistant-chats"] });
      }
      await askAssistant(targetId, question.trim());
      setQuestion("");
      await queryClient.invalidateQueries({ queryKey: ["assistant-messages", targetId] });
    } catch {
      toast.error("Не удалось получить ответ ассистента");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <h1>AI-Ассистент по учёбе</h1>
          <p className={cls.muted}>Спросите про расписание, домашние задания, табель и расчёт скидки — ассистент покажет источники ответа.</p>
        </section>

        <div className={cls.chatShell}>
          <aside className={cls.panel}>
            <button type="button" className={cls.button} style={{ width: "100%" }} onClick={handleNewChat}>
              + Новый диалог
            </button>
            <div className={cls.stack} style={{ marginTop: "12px", gap: "8px" }}>
              {chats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`${cls.tab} ${c.id === activeId ? cls.tabActive : ""}`}
                  style={{ textAlign: "left" }}
                  onClick={() => setActiveId(c.id)}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </aside>

          <section className={cls.panel} style={{ display: "grid", gap: "12px" }}>
            <div className={cls.messageList}>
              {(msgsQ.data || []).length === 0 ? (
                <p className={cls.muted}>Задайте первый вопрос, например: «Когда следующее занятие и какая у меня скидка?»</p>
              ) : (
                (msgsQ.data || []).map((m) => (
                  <div key={m.id} className={`${cls.msgBubble} ${m.role === "user" ? cls.msgSelf : ""}`}>
                    <div>{m.content}</div>
                    {Array.isArray(m.sources) && m.sources.length > 0 && (
                      <div className={cls.row} style={{ marginTop: "8px" }}>
                        {m.sources.map((src, idx) => (
                          <span key={idx} className={cls.badge}>{src.label || src.type}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form className={cls.row} onSubmit={handleAsk}>
              <input
                type="text"
                placeholder="Спросите про расписание, ДЗ или скидку…"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                style={{ flex: 1, minWidth: "180px", minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
                data-testid="assistant-input"
              />
              <button type="submit" className={cls.button} disabled={sending} data-testid="assistant-send-btn">
                {sending ? "Думаю…" : "Спросить"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
