import { LoginForm } from "./LoginForm";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-lotus-50 to-leaf-50 p-4">
      <div className="card w-full max-w-sm p-6">
        <div className="mb-5 flex flex-col items-center text-center">
          <img src="/icon.svg" alt="" className="mb-2 h-16 w-16" />
          <h1 className="text-xl font-bold text-lotus-700">Búp Sen</h1>
          <p className="text-sm text-stone-500">Quản lý cúng dường & từ thiện</p>
        </div>
        <LoginForm next={next ?? "/"} />
        <p className="mt-4 text-center text-xs text-stone-400">
          Mật khẩu quản lý: được thêm/sửa dữ liệu. Mật khẩu xem: chỉ xem.
        </p>
      </div>
    </div>
  );
}
