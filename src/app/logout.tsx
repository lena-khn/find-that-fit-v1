import { LogoutSheet } from '@/components/logout-sheet';
import { usePhoneFrame } from '@/hooks/use-phone-frame';
import { goBack, leaveToWelcome } from '@/lib/navigation';
import { pinnedBottom } from '@/lib/screen-gap';

export default function LogoutScreen() {
  const { frameWidth: column, scale, insets } = usePhoneFrame();

  return (
    <LogoutSheet
      visible
      scale={scale}
      width={column}
      bottom={pinnedBottom(scale, insets.bottom)}
      onStay={() => goBack('/settings')}
      onLogout={leaveToWelcome}
    />
  );
}
