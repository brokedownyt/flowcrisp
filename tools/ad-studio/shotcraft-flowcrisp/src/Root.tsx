import { Composition } from 'remotion';
import { AIFL_TOTAL } from './aifl/Main';
import { ThemedFilm } from './themes/ThemedFilm';
import { FlowCrispMain, FLOWCRISP_TOTAL } from './flowcrisp/FlowCrispMain';
import { WhatsAppMain, WA_PROMO_TOTAL } from './flowcrisp/WhatsAppMain';

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="FlowCrispWhatsAppPromo"
        component={WhatsAppMain}
        durationInFrames={WA_PROMO_TOTAL}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FlowCrispPromo"
        component={FlowCrispMain}
        durationInFrames={FLOWCRISP_TOTAL}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="AiflPromo"
        component={ThemedFilm}
        defaultProps={{theme: 'ink-press'}}
        durationInFrames={AIFL_TOTAL}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
