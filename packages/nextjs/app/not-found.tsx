import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-base-200 flex flex-col items-center justify-center relative overflow-hidden">
      {/* 梦幻背景光效 */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[20%] left-[20%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-[20%] right-[20%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-[100px] animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 glass-card p-12 rounded-3xl text-center max-w-md mx-auto shadow-2xl border border-white/20">
        <h1 className="text-9xl font-bold m-0 mb-4 dreamy-text">404</h1>
        <h2 className="text-3xl font-semibold m-0 mb-2">Page Not Found</h2>
        <p className="text-base-content/70 m-0 mb-8 text-lg">抱歉，您寻找的农业未来似乎还在迷雾中...</p>
        <Link href="/" className="btn btn-primary btn-lg rounded-full px-8 shadow-lg shadow-primary/30 hover:scale-105 transition-transform">
          返回首页
        </Link>
      </div>
    </div>
  );
}
