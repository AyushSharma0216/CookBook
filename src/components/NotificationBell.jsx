import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, ChefHat } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function NotificationBell({ className = "" }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.listNotifications();
      setItems(data.notifications || []);
      setUnread(data.unread_count ?? 0);
    } catch {
      setItems([]);
      setUnread(0);
    }
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;
    const id = setInterval(load, 45000);
    return () => clearInterval(id);
  }, [load, user]);

  useEffect(() => {
    if (!open) return;
    load();
    function onDoc(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, load]);

  if (!user) return null;

  async function markAllRead() {
    try {
      await api.markAllNotificationsRead();
      setUnread(0);
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      /* ignore */
    }
  }

  async function onItemClick(n) {
    if (!n.read) {
      try {
        await api.markNotificationRead(n.id);
        setUnread((c) => Math.max(0, c - 1));
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute top-2 right-2.5 min-w-[8px] h-2 px-0.5 rounded-full bg-ember-500 ring-2 ring-cream-50" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="absolute right-0 top-full mt-2 w-[min(100vw-2rem,340px)] rounded-2xl bg-cream-50 border border-forest-500/10 shadow-float overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-forest-500/8">
              <span className="font-serif text-[1.05rem] text-forest-700">
                Kitchen updates
              </span>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[11px] text-ember-500 font-medium hover:text-ember-600"
                >
                  Mark all read
                </button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {items.length === 0 ? (
                <li className="px-4 py-8 text-center text-[13px] text-forest-500/65">
                  No notifications yet. Follow cooks to see their posts here.
                </li>
              ) : (
                items.map((n) => (
                  <li key={n.id}>
                    <NotifRow n={n} onPick={() => onItemClick(n)} />
                  </li>
                ))
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotifRow({ n, onPick }) {
  const body = (
    <div
      className={`flex gap-3 px-4 py-3 hover:bg-cream-100 transition-colors ${
        !n.read ? "bg-ember-500/5" : ""
      }`}
    >
      <span className="h-9 w-9 rounded-full bg-forest-500/10 grid place-items-center shrink-0 text-forest-600">
        <ChefHat size={16} />
      </span>
      <div className="min-w-0 text-left">
        <p className="text-[13px] text-forest-700 leading-snug">{n.message}</p>
        <p className="text-[11px] text-forest-500/55 mt-0.5">{n.time_ago}</p>
      </div>
    </div>
  );

  if (n.link) {
    return (
      <Link to={n.link} onClick={onPick} className="block">
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onPick} className="w-full block">
      {body}
    </button>
  );
}
