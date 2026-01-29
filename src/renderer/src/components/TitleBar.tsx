import { Package } from 'lucide-react'

export const TitleBar = () => {
  return (
    <div
      className="h-[30px] bg-bg-dark flex items-center justify-between px-3 select-none border-b border-[#3e3e42] w-full"
      style={{ WebkitAppRegion: 'drag' } as any}
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Package size={14} />
          <span className="font-semibold">Resource Pack Manager</span>
        </div>
      </div>
    </div>
  )
}
