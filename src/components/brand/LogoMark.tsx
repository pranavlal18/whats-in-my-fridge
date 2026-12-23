import { Path, Svg } from 'react-native-svg';
import { MARK_BODY, MARK_HANDLE, MARK_SEAM } from './markPaths';

type LogoMarkProps = {
  size?: number;
  color: string;
};

/**
 * The brand mark: a fridge whose door seam and handle are true holes.
 * Geometry is generated from scripts/build-brand-assets.mjs so the in-app
 * logo always matches the app icon and favicon.
 */
export function LogoMark({ size = 32, color }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityLabel="What's in My Fridge">
      <Path fill={color} fillRule="evenodd" d={`${MARK_BODY} ${MARK_SEAM} ${MARK_HANDLE}`} />
    </Svg>
  );
}
