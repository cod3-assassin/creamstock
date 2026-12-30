import { SettingsProvider } from './SettingsContext';
import { FactoryProvider } from './FactoryContext';

export default function AppProvider({ children }) {
  return (
    <SettingsProvider>
      <FactoryProvider>
        {children}
      </FactoryProvider>
    </SettingsProvider>
  );
}
