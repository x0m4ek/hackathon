import type { CategoryIcon } from '@eventloop/shared';
import {
  Briefcase,
  Code,
  Coffee,
  Globe,
  GraduationCap,
  Heart,
  type LucideIcon,
  Mic,
  Music,
  PartyPopper,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';

/** Lucide component for each icon name an organizer can pick for a category. */
export const CATEGORY_ICON: Record<CategoryIcon, LucideIcon> = {
  sparkles: Sparkles,
  code: Code,
  mic: Mic,
  wrench: Wrench,
  coffee: Coffee,
  'party-popper': PartyPopper,
  'graduation-cap': GraduationCap,
  briefcase: Briefcase,
  music: Music,
  trophy: Trophy,
  heart: Heart,
  globe: Globe,
};
