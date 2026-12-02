import {TIMELINE_DEMO} from '../examples/timeline-demo';
import {VISUAL_DEMO} from '../examples/visual-demo';
import React from 'react';
import {Composition} from 'remotion';
import {CaptionedVideo} from './CaptionedVideo';
import {EduVideo} from './EduVideo';
import {ProVideo} from './ProVideo';
import {KnuckleShort} from './Knuckle';
import {DEFAULTS, FPS, getSize, baseFrames, creditsFrames} from './config';

const SZ = getSize(DEFAULTS.size);

const calc = ({props}) => {
  const base = Math.max(1, Math.round((props.duration || 5) * FPS));
  const credits = props.credits ? Math.round((props.creditsDuration || 8) * FPS) : 0;
  return {
    durationInFrames: base + credits,
    width: props.width || SZ.width,
    height: props.height || SZ.height,
  };
};

const calcPro = ({props}) => ({
  durationInFrames: baseFrames(props) + creditsFrames(props),
  width: props.width || SZ.width,
  height: props.height || SZ.height,
});

export const Root = () => (
  <>
    <Composition id="KnuckleShort" component={KnuckleShort} durationInFrames={810} fps={FPS} width={720} height={1280} defaultProps={{lines: [{text: 'هيحصل إيه لو طقطقت صوابعك كل يوم؟'}, {text: 'الناس بتقولك هتجيلك خشونة، بس الدراسات ما لقتش علاقة بين طقطقة الصوابع وخشونة المفاصل.'}, {text: 'الصوت ده مرتبط بفقاعات غاز جوه سائل المفصل، مش عضم بيحتك ببعضه!'}, {text: 'لكن لو الطقطقة معاها وجع أو ورم، اكشف ومتطقطقهاش بالعافية.'}, {text: 'إنت بقى بتطقطق صوابعك ولا الصوت ده بيعصبك؟'}], starts: [0, 3, 8.5, 13.2, 17.8], durs: [2.8, 5.4, 4.5, 4.4, 4.4], total: 22.5}} calculateMetadata={({props}) => ({durationInFrames: Math.round(props.total * FPS) + 8})} />
    <Composition id="TimelineDemo" component={ProVideo} durationInFrames={240} fps={FPS} width={1280} height={720} defaultProps={TIMELINE_DEMO} calculateMetadata={calcPro} />
    <Composition id="VisualDemo" component={ProVideo} durationInFrames={750} fps={FPS} width={720} height={1280} defaultProps={VISUAL_DEMO} calculateMetadata={calcPro} />
    <Composition
      id="Pro"
      component={ProVideo}
      durationInFrames={300}
      fps={FPS}
      width={SZ.width}
      height={SZ.height}
      defaultProps={{
        ...DEFAULTS,
        video: '', thumb: '', width: SZ.width, height: SZ.height, duration: 10,
        words: [], segments: [], elements: [],
      }}
      calculateMetadata={calcPro}
    />

    {}
    <Composition
      id="Captions"
      component={CaptionedVideo}
      durationInFrames={150}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{
        video: '', width: 1080, height: 1920, duration: 5, words: [],
        style: 'reels', zoom: true, lowerThird: '', transition: 'auto', fade: true,
        segments: [], elements: [], cut: false, fx: {},
      }}
      calculateMetadata={calc}
    />
    <Composition
      id="Edu"
      component={EduVideo}
      durationInFrames={150}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{video: '', width: 1080, height: 1920, duration: 5, words: [], segments: [], elements: []}}
      calculateMetadata={calc}
    />
  </>
);
