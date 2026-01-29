import { 
  File, 
  FileJson, 
  Image as ImageIcon, 
  Music, 
  Settings, 
  FileText, 
  FileArchive,
  Folder,
  FolderOpen,
  Box,
  Code
} from 'lucide-react'

export const getFileIcon = (fileName: string, isDirectory: boolean, isOpen?: boolean, className?: string) => {
  if (isDirectory) {
    const folderColor = className || "text-blue-400"
    return isOpen ? <FolderOpen size={16} className={folderColor} /> : <Folder size={16} className={folderColor} />
  }

  const extension = fileName.split('.').pop()?.toLowerCase()

  switch (extension) {
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
      return <ImageIcon size={16} className={className || "text-emerald-400"} />
    
    case 'json':
      return <FileJson size={16} className={className || "text-yellow-400"} />
    
    case 'mcmeta':
      return <Settings size={16} className={className || "text-blue-300"} />
    
    case 'ogg':
    case 'mp3':
    case 'wav':
      return <Music size={16} className={className || "text-pink-400"} />
    
    case 'fsh':
    case 'vsh':
    case 'glsl':
      return <Code size={16} className={className || "text-cyan-400"} />
    
    case 'properties':
    case 'lang':
      return <Settings size={16} className={className || "text-orange-300"} />
    
    case 'txt':
    case 'md':
      return <FileText size={16} className={className || "text-gray-400"} />
    
    case 'zip':
    case 'rar':
    case '7z':
      return <FileArchive size={16} className={className || "text-orange-400"} />

    case 'jem': // Optifine entity models
    case 'jpm': // Optifine part models
      return <Box size={16} className={className || "text-purple-400"} />
      
    default:
      return <File size={16} className={className || "text-gray-400"} />
  }
}
