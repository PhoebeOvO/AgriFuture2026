"use client";

import { Suspense, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useLanguage } from "~~/components/LanguageProvider";

function LoginForm() {
  const { language } = useLanguage();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get("email")?.trim() ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    router.prefetch("/");
  }, [router]);

  useEffect(() => {
    const fromUrl = searchParams.get("email")?.trim();
    if (fromUrl) setEmail(fromUrl);
  }, [searchParams]);

  const copy = {
    en: {
      title: "Sign in",
      subtitle: "Use your account credentials",
      email: "Email",
      password: "Password",
      submit: "Sign in",
      noAccount: "No account?",
      register: "Register",
    },
    zh: {
      title: "登录",
      subtitle: "使用邮箱与密码登录",
      email: "邮箱",
      password: "密码",
      submit: "登录",
      noAccount: "没有账号？",
      register: "去注册",
    },
  } as const;
  const t = copy[language];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, lang: language }),
        credentials: "same-origin",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? (language === "zh" ? "登录失败" : "Login failed"));
        return;
      }
      startTransition(() => {
        router.push("/");
      });
      toast.success(language === "zh" ? "登录成功" : "Signed in", { duration: 2000 });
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
            <span className="label-text text-sm mb-1">{t.password}</span>
            <input
              type="password"
              autoComplete="current-password"
              className="input input-bordered w-full rounded-xl"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary rounded-full mt-2" disabled={loading}>
            {loading ? <span className="loading loading-spinner loading-sm" /> : t.submit}
          </button>
        </form>
        <p className="text-sm mt-6 text-center opacity-80">
          {t.noAccount}{" "}
          <Link href="/auth/register" className="link link-primary">
            {t.register}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center px-4 py-24">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
