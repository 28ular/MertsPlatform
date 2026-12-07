import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { createChat, getChatMessages, getChats, sendChatMessage } from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "./academy.module.scss";

export function ChatsPage() {
  const queryClient = useQueryClient();
  const { data: profile } = useMe();
  const myId = profile?.user?.id;
  const chatsQ = useQuery({ queryKey: ["chats"], queryFn: getChats });
  const [activeId, setActiveId] = useState(null);
  const [text, setText] = useState("");
  const [roomName, setRoomName] = useState("");
  const [sending, setSending] = useState(false);

  const rooms = chatsQ.data || [];
  useEffect(() => {
    if (!activeId && rooms.length > 0) setActiveId(rooms[0].id);
  }, [activeId, rooms]);

  const msgsQ = useQuery({
    queryKey: ["chat-messages", activeId],
    queryFn: () => getChatMessages(activeId),
    enabled: Boolean(activeId),
  });

  if (chatsQ.isPending) return <Loader />;

  async function handleCreateRoom(e) {
    e.preventDefault();
    try {
      const created = await createChat({ name: roomName.trim() || "Групповой чат", isGroup: true });
      setRoomName("");
      await queryClient.invalidateQueries({ queryKey: ["chats"] });
      setActiveId(created.id);
    } catch {
      toast.error("Не удалось создать чат");
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!activeId || !text.trim() || sending) return;
    setSending(true);
    try {
      await sendChatMessage(activeId, text.trim());
      setText("");
      await queryClient.invalidateQueries({ queryKey: ["chat-messages", activeId] });
    } catch {
      toast.error("Не удалось отправить сообщение");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <h1>Чаты</h1>
          <p className={cls.muted}>Групповые и личные чаты с менторами и одногруппниками.</p>
        </section>

        <div className={cls.chatShell}>
          <aside className={cls.panel}>
            <form className={cls.stack} style={{ gap: "8px" }} onSubmit={handleCreateRoom}>
              <input
                placeholder="Название нового чата…"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                style={{ minHeight: "40px", padding: "6px 10px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
              />
              <button type="submit" className={cls.button}>+ Создать чат</button>
            </form>
            <div className={cls.stack} style={{ marginTop: "12px", gap: "8px" }}>
              {rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`${cls.tab} ${r.id === activeId ? cls.tabActive : ""}`}
                  style={{ textAlign: "left" }}
                  onClick={() => setActiveId(r.id)}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </aside>

          <section className={cls.panel} style={{ display: "grid", gap: "12px" }}>
            <div className={cls.messageList}>
              {(msgsQ.data || []).length === 0 ? (
                <p className={cls.muted}>Сообщений пока нет.</p>
              ) : (
                (msgsQ.data || []).map((m) => (
                  <div key={m.id} className={`${cls.msgBubble} ${m.senderId === myId ? cls.msgSelf : ""}`}>
                    <div>{m.content}</div>
                    <div className={cls.muted} style={{ fontSize: "0.75rem", marginTop: "4px" }}>
                      {new Date(m.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form className={cls.row} onSubmit={handleSend}>
              <input
                type="text"
                placeholder="Написать сообщение…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={!activeId}
                style={{ flex: 1, minWidth: "180px", minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
              />
              <button type="submit" className={cls.button} disabled={!activeId || sending}>
                Отправить
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
