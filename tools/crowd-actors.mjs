import * as GFX from 'madness-engine/gfx';
import { createHero } from 'madness-engine/people';

// Same figures and skeletons as the athletes, in street clothes. Bake each of the
// three reactions offline so there is no rigging work or wardrobe download in play.
export async function* spectators() {
  for (const figure of ['male', 'female']) {
    const actor = await createHero(GFX, { figure, includeWardrobe: true, textureSize: 128, cape: false, crest: false });
    const looks = figure === 'male' ? [
      ['varsity', 'crop', 'Rib crew', 'Varsity', '#bb815e', '#281e1d', 1.84],
      ['henley', 'quiff', 'Henley', 'None', '#ffdbbd', '#88482e', 1.77],
    ] : [
      ['knit', 'bob', 'Rib crew', 'None', '#f5c398', '#382421', 1.72],
    ];
    for (const [who, hairStyle, Top, Outer, Skin, Hair, Height] of looks) {
      actor.customize({ ...actor.looks.Varsity, Top, Outer, Bottom: 'Jeans', hairStyle,
        features: { Height, Muscle: 0.02, Mass: who === 'varsity' ? 0.12 : 0, Jaw: who === 'henley' ? 0.32 : -0.12 },
        colors: { ...actor.looks.Varsity.colors, Skin, Hair } });
      yield { actor, who, hair: new GFX.Color(Hair) };
    }
    const Hair = '#593626';
    actor.customize({ ...actor.looks.Office, colors: { ...actor.looks.Office.colors, Hair }, hairStyle: figure === 'male' ? 'crop' : 'bob',
      features: { Height: figure === 'male' ? 1.81 : 1.72, Muscle: 0, Mass: 0.08, Age: 0.55 } });
    yield { actor, who: figure === 'male' ? 'judge' : 'dame', hair: new GFX.Color(Hair), detail: 'table' };
    actor.dispose();
  }
}
