import { RoleTabs } from '@/components/tabs';

export default function FamilyTabs() {
  return (
    <RoleTabs
      tabs={[
        { name: 'index', title: 'Home', icon: 'home' },
        { name: 'book', title: 'Book', icon: 'calendar_add_on' },
        { name: 'health', title: 'Health', icon: 'favorite' },
        { name: 'hub', title: 'Family', icon: 'family_restroom' },
        { name: 'settings', title: 'Settings', icon: 'settings' },
      ]}
    />
  );
}
