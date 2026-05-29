import { LucideIcon } from 'lucide-react';
import { Role } from '../contexts/AuthContext';

export interface NavItem {
  title: string;
  path: string;
  icon: LucideIcon;
  roles: Role[];
}
