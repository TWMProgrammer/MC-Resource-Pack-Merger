import { Filter } from 'lucide-react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface ImportToolbarProps {
  defaultResolution: 'skip' | 'overwrite'
  updateDefaultResolution: (v: 'skip' | 'overwrite') => void
  newCount: number
  conflictCount: number
}

export const ImportToolbar = ({ defaultResolution, updateDefaultResolution, newCount, conflictCount }: ImportToolbarProps) => {
  return (
    <div className="h-14 flex-shrink-0 border-b border-white/5 bg-white/[0.02] flex items-center justify-between px-6">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-text-primary/40" />
          <span className="text-[10px] font-black uppercase tracking-widest text-text-primary/40">Default Action</span>
        </div>
        <RadioGroup
          value={defaultResolution}
          onValueChange={(v) => updateDefaultResolution(v as 'skip' | 'overwrite')}
          className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/5"
        >
          <div className="flex items-center">
            <RadioGroupItem value="skip" id="skip" className="sr-only" />
            <Label
              htmlFor="skip"
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all",
                defaultResolution === 'skip' ? "bg-white/10 text-white shadow-sm" : "text-white/30 hover:text-white/50"
              )}
            >
              Skip All
            </Label>
          </div>
          <div className="flex items-center">
            <RadioGroupItem value="overwrite" id="overwrite" className="sr-only" />
            <Label
              htmlFor="overwrite"
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all",
                defaultResolution === 'overwrite' ? "bg-yellow-500/20 text-yellow-400 shadow-sm" : "text-white/30 hover:text-white/50"
              )}
            >
              Overwrite All
            </Label>
          </div>
        </RadioGroup>
      </div>

      <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/5 border border-green-500/10">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-green-500/80">{newCount} New</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
          <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />
          <span className="text-yellow-500/80">{conflictCount} Conflicts</span>
        </div>
      </div>
    </div>
  )
}
