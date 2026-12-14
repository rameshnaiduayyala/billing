import React from 'react'
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  Leaf,
  Lock,
  LogOut,
  Mail,
  Plus,
  Printer,
  Settings,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react'

const icons = {
  leaf: Leaf,
  plus: Plus,
  trash: Trash2,
  upload: Upload,
  printer: Printer,
  download: Download,
  chevron: ChevronDown,
  chevronRight: ChevronRight,
  arrowRight: ArrowRight,
  settings: Settings,
  building: Building2,
  user: User,
  calendar: Calendar,
  clock: Clock,
  grip: GripVertical,
  x: X,
  document: FileText,
  eye: Eye,
  eyeOff: EyeOff,
  lock: Lock,
  mail: Mail,
  logOut: LogOut,
}

export default function Icon({ name, size = 18, strokeWidth = 1.75, className = '' }) {
  const Component = icons[name]
  if (!Component) return null
  return <Component size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />
}
