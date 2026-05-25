"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserCircleIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useAuthUser } from "~~/components/AuthUserProvider";
import { useLanguage } from "~~/components/LanguageProvider";
import { useOutsideClick } from "~~/hooks/scaffold-eth";
import { ROLE_LABELS } from "~~/utils/auth/roles";

export function AuthHeader() {
  const { language } = useLanguage();
  const router = useRouter();
  const { user, refresh, updateUser } = useAuthUser();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const authMenuRef = useRef<HTMLDetailsElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useOutsideClick(authMenuRef, () => {
    authMenuRef.current?.removeAttribute("open");
  });

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    authMenuRef.current?.removeAttribute("open");
    refresh();
    router.replace("/auth/login");
  }

  async function onAvatarPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/auth/avatar", { method: "POST", body: fd, credentials: "same-origin" });
      const data = (await res.json()) as { error?: string; avatarUrl?: string };
      if (!res.ok) {
        toast.error(data.error ?? (language === "zh" ? "上传失败" : "Upload failed"));
        return;
      }
      if (data.avatarUrl) {
        updateUser({ avatarUrl: data.avatarUrl });
      }
      toast.success(language === "zh" ? "头像已更新" : "Avatar updated");
      authMenuRef.current?.removeAttribute("open");
      refresh();
    } catch {
      toast.error(language === "zh" ? "网络错误" : "Network error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  if (user === undefined) {
    return <span className="loading loading-spinner loading-xs text-primary" aria-hidden />;
  }

  if (user) {
    const roleLabel = ROLE_LABELS[user.role]?.[language] ?? user.role;
    const label =
      language === "zh" ? `${user.username}（${roleLabel}）` : `${user.username} (${roleLabel})`;

    return (
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-[min(18rem,42vw)] sm:max-w-[min(22rem,50vw)]">
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-hidden
          onChange={onAvatarPicked}
        />
        <details ref={authMenuRef} className="dropdown dropdown-end shrink-0">
          <summary
            className="btn btn-ghost btn-circle rounded-full border border-base-content/10 hover:border-primary/40 list-none [&::-webkit-details-marker]:hidden p-0 overflow-hidden"
            aria-label={language === "zh" ? "账户菜单" : "Account menu"}
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- dynamic user URL from same-origin API
              <img
                key={user.avatarUrl}
                src={user.avatarUrl}
                alt=""
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <UserCircleIcon className="h-7 w-7 opacity-90 m-0.5" />
            )}
          </summary>
          <ul className="menu menu-sm dropdown-content mt-3 p-2 shadow-xl bg-base-100/95 backdrop-blur-md rounded-2xl w-52 border border-base-content/10 z-[100]">
            <li className="px-3 py-2 border-b border-base-content/10">
              <p className="text-xs opacity-60 truncate" title={user.email}>
                {user.email}
              </p>
            </li>
            <li>
              <button
                type="button"
                className="rounded-xl"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : language === "zh" ? (
                  "更换头像"
                ) : (
                  "Change avatar"
                )}
              </button>
            </li>
            <li>
              <button type="button" className="text-error active:bg-error/10 rounded-xl" onClick={() => void logout()}>
                {language === "zh" ? "退出登录" : "Log out"}
              </button>
            </li>
          </ul>
        </details>
        <span
          className="text-xs sm:text-sm font-medium truncate opacity-90 shrink min-w-0"
          title={`${label} · ${user.email}`}
        >
          {label}
        </span>
      </div>
    );
  }

  return null;
}
