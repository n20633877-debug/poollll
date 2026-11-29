import {
  Activity,
  Bot,
  CalendarClock,
  Compass,
  Home,
  Leaf,
} from 'lucide-react';
import type { AppView, HouseholdProfile } from '../types/breathewise';

export const DEFAULT_HOUSEHOLD_PROFILE: HouseholdProfile = {
  householdSize: 3,
  hasChildren: true,
  hasOlderAdults: false,
  respiratorySensitivity: 'standard',
  workStart: '09:00',
  workEnd: '17:30',
  schoolStart: '08:15',
  schoolEnd: '15:15',
  exercisePreference: 'outdoor_morning',
  transportMode: 'public_transit',
  commuteMinutes: 35,
  customNotes: '',
};

export const TOP_NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'dashboard', label: 'Air Quality' },
  { view: 'assistant', label: 'AI Advisor' },
  { view: 'routine', label: 'Daily Routine' },
  { view: 'indoor', label: 'Indoor Air' },
  { view: 'impact', label: 'Impact' },
];

export const WORKSPACE_TABS: Array<{
  view: AppView;
  label: string;
  icon: typeof Activity;
}> = [
  { view: 'dashboard', label: 'Air Quality', icon: Activity },
  { view: 'assistant', label: 'AI Advisor', icon: Bot },
  { view: 'routine', label: 'Daily Routine', icon: CalendarClock },
  { view: 'indoor', label: 'Indoor Air', icon: Home },
  { view: 'impact', label: 'Impact Tracker', icon: Leaf },
  { view: 'community', label: 'Community', icon: Compass },
];
