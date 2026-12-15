import { createContext, type ReactNode, useContext, useState } from 'react';

import { type Elder, elders as seed } from '@/data/mock';

type ElderState = {
  elders: Elder[];
  active: Elder;
  select: (id: string) => void;
  add: (elder: Omit<Elder, 'id' | 'vitals'>) => void;
};

const ElderContext = createContext<ElderState | null>(null);

/** Which elder profile the family member is looking at (shared across the Family tabs). */
export function ElderProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState(seed);
  const [activeId, setActiveId] = useState(seed[0].id);
  const active = list.find((e) => e.id === activeId) ?? list[0];

  const add: ElderState['add'] = (elder) => {
    const id = `custom-${Date.now()}`;
    setList((l) => [...l, { ...elder, id, vitals: { bp: '120/80', sugar: '102', spo2: '98%', pulse: '70 bpm' } }]);
    setActiveId(id);
  };

  return (
    <ElderContext.Provider value={{ elders: list, active, select: setActiveId, add }}>
      {children}
    </ElderContext.Provider>
  );
}

export function useElder() {
  const ctx = useContext(ElderContext);
  if (!ctx) throw new Error('useElder must be used inside <ElderProvider>');
  return ctx;
}
