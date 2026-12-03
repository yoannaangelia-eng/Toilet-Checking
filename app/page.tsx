'use client'
import { useRouter } from 'next/navigation'

export default function RoleSelectionPage() {
  const router = useRouter()

  return (
    <div className="login-bg">
      <div className="login-card flex flex-col items-center py-10 px-8">
        <h1 className="login-title">
          CleanCheck
          <br />
          Enterprise
        </h1>
        <p className="login-subtitle mb-10">Pilih sesuai kebutuhan</p>

        <div className="w-full space-y-6 mt-2 mb-4">
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="w-full bg-[#E8F39C] hover:bg-[#dfec86] active:scale-[0.98] text-[#1A1A1A] font-bold text-base tracking-wide py-8 rounded-[20px] shadow-sm transition cursor-pointer"
          >
            KARYAWAN
          </button>

          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="w-full bg-[#E8F39C] hover:bg-[#dfec86] active:scale-[0.98] text-[#1A1A1A] font-bold text-base tracking-wide py-8 rounded-[20px] shadow-sm transition cursor-pointer"
          >
            SUPERVISOR
          </button>
        </div>
      </div>
    </div>
  )
}