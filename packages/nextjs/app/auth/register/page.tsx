"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useLanguage } from "~~/components/LanguageProvider";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "~~/utils/auth/roles";

export default function RegisterPage() {
  const { language } = useLanguage();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("consumer");
  const [loading, setLoading] = useState(false);

  const copy = {
    en: {
      title: "Create account",
      subtitle: "Choose a username, role, and secure password",
      email: "Email",
      username: "Username (2–32 chars, letters / numbers / _ / - / Chinese)",
      password: "Password (min 8 characters)",
      role: "Role",
      submit: "Register",
      hasAccount: "Already have an account?",
      login: "Sign in",
    },
    zh: {
      title: "注册账号",
      subtitle: "设置用户名、角色与安全密码",
      email: "邮箱",
      username: "用户名（2–32 位，字母数字下划线、连字符或中文）",
      password: "密码（至少 8 位）",
      role: "角色",
      submit: "注册",
      hasAccount: "已有账号？",
      login: "去登录",
    },
  } as const;
  const t = copy[language];

  useEffect(() => {
    router.prefetch("/auth/login");
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          username: username.trim(),
          password,
          role,
        }),
        credentials: "same-origin",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? (language === "zh" ? "注册失败" : "Registration failed"));
        return;
      }
      const qs = new URLSearchParams();
      qs.set("email", email.trim());
      startTransition(() => {
        router.replace(`/auth/login?${qs.toString()}`);
      });
      toast.success(language === "zh" ? "注册成功，请登录" : "Account created. Please sign in.", { duration: 2000 });
    } catch {
      toast.error(language === "zh" ? "网络错误" : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-3xl border border-base-content/10 p-8 shadow-xl">
        <h1 className="text-2xl font-bold dreamy-gradient-text">{t.title}</h1>
        <p className="text-sm opacity-70 mt-1 mb-6">{t.subtitle}</p>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <label className="form-control w-full">
            <span className="label-text text-sm mb-1">{t.email}</span>
            <input
              type="email"
              autoComplete="email"
              className="input input-bordered w-full rounded-xl"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="form-control w-full">
            <span className="label-text text-sm mb-1">{t.username}</span>
            <input
              type="text"
              autoComplete="username"
              className="input input-bordered w-full rounded-xl"
              value={username}
              onChange={e => setUsername(e.target.value)}
              minLength={2}
              maxLength={32}
              required
            />
          </label>
          <label className="form-control w-full">
            <span className="label-text text-sm mb-1">{t.password}</span>
            <input
              type="password"
              autoComplete="new-password"
              className="input input-bordered w-full rounded-xl"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>
          <label className="form-control w-full">
            <span className="label-text text-sm mb-1">{t.role}</span>
            <select
              className="select select-bordered w-full rounded-xl"
              value={role}
              onChange={e => setRole(e.target.value as UserRole)}
            >
              {USER_ROLES.map(r => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r][language]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-primary rounded-full mt-2" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-sm" /> : t.submit}
          </button>
        </form>
        <p className="text-sm mt-6 text-center opacity-80">
          {t.hasAccount}{" "}
          <Link href="/auth/login" className="link link-primary">
            {t.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
