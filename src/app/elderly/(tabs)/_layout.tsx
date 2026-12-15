import { RoleTabs } from '@/components/tabs';

export default function ElderlyTabs() {
  return (
    <RoleTabs
      large
      tabs={[
        { name: 'index', title: 'Home', icon: 'home' },
        { name: 'album', title: 'Family', icon: 'photo_library' },
        { name: 'voice', title: 'Listen', icon: 'headphones' },
      ]}
    />
  );
}
