import { RoleTabs } from '@/components/tabs';

export default function CaregiverTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Home', icon: 'home' },
        { name: 'jobs', title: 'Jobs', icon: 'work' },
        { name: 'earnings', title: 'Earnings', icon: 'account_balance_wallet' },
        { name: 'growth', title: 'Growth', icon: 'workspace_premium' },
      ]}
    />
  );
}
