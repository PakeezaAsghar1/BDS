import { Campaign } from '../types';

export function getTodayLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isCampaignDatePassed(dateStr?: string): boolean {
  if (!dateStr) return false;
  const normalized = dateStr.trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return normalized < getTodayLocalIsoDate();
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return parsed < todayStart;
}

export function isCampaignPast(camp: Campaign): boolean {
  return (
    camp.status === 'Completed' ||
    camp.status === 'Cancelled' ||
    isCampaignDatePassed(camp.date)
  );
}

export function getEffectiveCampaignStatus(camp: Campaign): Campaign['status'] {
  if (camp.status === 'Cancelled') return 'Cancelled';
  if (camp.status === 'Completed' || isCampaignDatePassed(camp.date)) return 'Completed';
  return camp.status;
}
