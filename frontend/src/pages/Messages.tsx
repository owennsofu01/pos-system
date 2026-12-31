import { FormEvent, useEffect, useRef, useState } from "react";
import { channelsService } from "../services/channels.service";
import { useAuth } from "../hooks/useAuth";
import { useLoad } from "../hooks/useLoad";
import { toast } from "../store/toastStore";
import { errorText } from "../utils/errorText";
import { formatClock } from "../utils/format";
import { plural } from "../utils/labels";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { Page } from "../components/ui/Page";
import { Panel } from "../components/ui/Panel";
import { Tag } from "../components/ui/Tag";
import { EmptyState, ErrorState, LoadingRows } from "../components/ui/States";
import { cn } from "../utils/cn";

export function MessagesPage() {
  const { staff } = useAuth();
  const list = useLoad(channelsService.list);
  const [picked, setPicked] = useState<string | null>(null);
  // Phones show the list or a conversation, so nothing opens until it's picked.
  const wide = window.matchMedia("(min-width: 768px)").matches;
  const activeId = picked ?? (wide ? list.data?.[0]?.id ?? null : null);
  const active = list.data?.find(c => c.id === activeId);

  const thread = useLoad(async () => {
    if (!activeId) return null;
    const { messages } = await channelsService.open(activeId);
    list.reload(); // opening marks it read
    return { id: activeId, messages };
  }, [activeId]);
  const messages = thread.data?.id === activeId ? thread.data?.messages : undefined;

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [messages?.length, activeId]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const msg = await channelsService.send(activeId, draft.trim());
      thread.setData(d => (d && d.id === msg.channelId ? { ...d, messages: [...d.messages, msg] } : d));
      setDraft("");
      list.reload();
    } catch (err) {
      toast.error(`Message not sent. ${errorText(err)}`);
    } finally {
      setSending(false);
    }
  }

  return (
    <Page title="Messages">
      <Panel className="grid md:grid-cols-[260px_minmax(0,1fr)] h-[calc(100dvh-10rem)] lg:h-[calc(100dvh-7.500rem)] min-h-[360px] overflow-hidden">
        <div className={cn("overflow-y-auto md:border-r border-divider md:block", picked && "hidden")}>
          {!list.data && (list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : <LoadingRows rows={4} />)}
          {list.data?.map(c => (
            <button key={c.id} type="button" aria-current={c.id === activeId || undefined} onClick={() => setPicked(c.id)}
              className={cn("block w-full text-left px-4 py-3 border-b border-divider/60 transition-colors", c.id === activeId ? "bg-accent-100" : "hover:bg-bg")}>
              <span className="flex items-center justify-between gap-2"><span className="font-medium">{c.name}</span>{c.unread > 0 && <Tag tone="accent">{c.unread} new</Tag>}</span>
              <span className="block text-sm text-muted truncate">{c.preview}</span>
            </button>
          ))}
        </div>

        <div className={cn("min-h-0 flex-col md:flex", picked ? "flex" : "hidden")}>
          <div className="flex-none flex items-center gap-1 px-2 md:px-5 py-2 min-h-14 border-b border-divider">
            <button type="button" aria-label="All conversations" onClick={() => setPicked(null)} className="md:hidden w-11 h-11 grid place-items-center rounded-md"><Icon name="back" /></button>
            {active && <div><h2 className="text-base">{active.name}</h2>{active.kind !== "direct" && <div className="text-[13px] text-muted">{plural(active.memberCount, "member")}</div>}</div>}
          </div>
          <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto p-4 md:p-5 flex flex-col gap-3">
            {activeId && !messages && (thread.error ? <ErrorState message={thread.error} onRetry={thread.reload} /> : <LoadingRows rows={3} />)}
            {messages?.length === 0 && <EmptyState title="No messages yet" />}
            {messages?.map(m => {
              const mine = m.from === staff?.name;
              return (
                <div key={m.id} className={cn("max-w-[85%] md:max-w-[70%]", mine ? "self-end" : "self-start")}>
                  <div className={cn("text-[13px] text-muted mb-0.5", mine && "text-right")}>{mine ? "You" : m.from} · {formatClock(m.occurredAt)}</div>
                  <div className={cn("px-3.5 py-2 rounded-lg break-words", mine ? "bg-accent text-white" : "bg-bg")}>{m.body}</div>
                </div>
              );
            })}
          </div>
          <form onSubmit={send} className="flex-none flex gap-2 p-3 border-t border-divider">
            <Input aria-label="Message" placeholder="Write a message" value={draft} onChange={e => setDraft(e.target.value)} />
            <Button type="submit" variant="primary" loading={sending} disabled={!draft.trim() || !activeId}>Send</Button>
          </form>
        </div>
      </Panel>
    </Page>
  );
}
