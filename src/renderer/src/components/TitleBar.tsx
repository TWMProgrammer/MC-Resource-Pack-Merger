import { Package } from 'lucide-react'

export const TitleBar = () => {
  return (
    <div
      className="h-[32px] bg-[#0a0a0a] flex items-center justify-between px-4 select-none border-b border-white/5 w-full"
      style={{ WebkitAppRegion: 'drag' } as any}
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-[11px] text-text-primary/40">
          <Package size={14} className="text-accent/60" />
          <span className="font-bold tracking-tight uppercase">Resource Pack Merger</span>
        </div>
      </div>
    </div>
  )
}
