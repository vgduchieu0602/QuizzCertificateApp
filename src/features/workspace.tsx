"use client";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import {
  BookOpen,
  NotebookText,
  History,
  Settings2,
  Moon,
  Sun,
  ChevronDown,
  LogOut,
  UserRound,
} from "lucide-react";
import { Login, Brand } from "./authentication/login";
import { auth } from "../infrastructure/supabase/browser_client";
import { message, request } from "./client";
import type { Actor, Course } from "../modules/domain";
type State = {
  actor: Actor;
  courses: Course[];
  pageSize: number;
  selectedCourse: string;
  selectCourse: (id: string) => void;
  refresh: () => Promise<void>;
};
const Context = createContext<State | null>(null);
export function useWorkspace() {
  return useContext(Context)!;
}
const links = [
  ["/dashboard", "Chứng chỉ", BookOpen],
  ["/notebook", "Sổ tay", NotebookText],
  ["/history", "Lịch sử", History],
  ["/admin", "Quản trị", Settings2],
] as const;
export function Workspace({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter();
  const [actor, profile] = useState<Actor>(),
    [courses, list] = useState<Course[]>([]),
    [selectedCourse, selectCourse] = useState(""),
    [pageSize, setPageSize] = useState(20),
    [user, login] = useState<string | null>(),
    [error, fail] = useState(""),
    [menu, toggle] = useState(false),
    [dark, theme] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    function outside(event: Event) {
      if (!account.current?.contains(event.target as Node)) toggle(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        toggle(false);
        account.current
          ?.querySelector<HTMLButtonElement>("[aria-expanded]")
          ?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  useEffect(() => {
    theme(localStorage.getItem("quizlab-color") === "dark");
    if (!auth) {
      login(null);
      return;
    }
    const { data } = auth.onAuthStateChange((_, s) =>
      login(s?.user.id ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  const themeButton = (
    <button
      aria-label={dark ? "Chế độ sáng" : "Chế độ tối"}
      onClick={() => {
        localStorage.setItem("quizlab-color", dark ? "light" : "dark");
        theme(!dark);
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );

  async function refresh() {
    const data = await request({ op: "list" });
    if (data.actor?.id === user) {
      profile(data.actor);
      setPageSize(data.pageSize!);
      list(data.courses ?? []);
    }
  }
  useEffect(() => {
    toggle(false);
    fail("");
    if (user === undefined) return;
    if (!user) {
      if (path !== "/login") router.replace("/login");
      return;
    }
    if (path === "/login" || path === "/") {
      router.replace("/dashboard");
      return;
    }
    let alive = true;
    function reload() {
      request({ op: "list" })
        .then((data) => {
          if (alive && data.actor?.id === user) {
            fail("");
            profile(data.actor);
            setPageSize(data.pageSize!);
            list(data.courses ?? []);
          }
        })
        .catch((e) => {
          if (alive) fail(message(e));
        });
    }
    reload();
    const timer =
      path === "/dashboard" || path.startsWith("/certificates/")
        ? setInterval(reload, 8000)
        : undefined;
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [user, path, router]);
  async function logout() {
    await auth?.signOut({ scope: "local" });
    profile(undefined);
    selectCourse("");
    list([]);
    login(null);
    router.replace("/login");
  }
  if (user === null) return <Login theme={themeButton} />;
  if (!actor || actor.id !== user || error)
    return (
      <main className="stack empty">
        <Brand />
        {error ? (
          <>
            <p>{error}</p>
            <button onClick={() => location.reload()}>Tải lại</button>
            <button onClick={logout}>Đăng xuất</button>
          </>
        ) : (
          <p>Đang tải không gian học tập…</p>
        )}
      </main>
    );
  return (
    <Context.Provider
      value={{
        actor,
        courses,
        pageSize,
        refresh,
        selectedCourse,
        selectCourse,
      }}
    >
      <header>
        <div className="wrap line">
          <Link href="/dashboard">
            <Brand />
          </Link>
          <nav aria-label="Điều hướng chính">
            {links.map(([url, title, I]) =>
              url === "/admin" && !actor.admin ? null : (
                <Link
                  key={url}
                  href={url}
                  className={
                    path.startsWith(url) ||
                    (url === "/dashboard" &&
                      /^\/(practice|certificates)/.test(path))
                      ? "active"
                      : ""
                  }
                >
                  <I />
                  {title}
                </Link>
              ),
            )}
          </nav>
          <div className="line account" ref={account}>
            {themeButton}
            <button
              aria-label="Tài khoản"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              <span className="avatar">{actor.email[0].toUpperCase()}</span>
              <span className="username">{actor.email.split("@")[0]}</span>
              <ChevronDown />
            </button>
            {menu && (
              <div className="card dropdown stack">
                <b>{actor.email}</b>
                <Link href="/profile" onClick={() => toggle(false)}>
                  <UserRound /> Hồ sơ của tôi
                </Link>
                {actor.admin && (
                  <Link href="/admin/users" onClick={() => toggle(false)}>
                    <Settings2 /> Thành viên
                  </Link>
                )}
                <button onClick={logout}>
                  <LogOut />
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main>
        {path.startsWith("/admin") && !actor.admin ? (
          <h2>Bạn không có quyền quản trị.</h2>
        ) : (
          children
        )}
      </main>
    </Context.Provider>
  );
}
export function Profile() {
  const { actor } = useWorkspace();
  return (
    <section className="card stack">
      <UserRound />
      <h1>Hồ sơ của tôi</h1>
      <p>{actor.email}</p>
      <p>{actor.admin ? "Quản trị viên" : "Học viên"}</p>
    </section>
  );
}
