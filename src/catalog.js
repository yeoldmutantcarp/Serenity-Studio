/**
 * Five carefully curated tactile worlds.
 * Each playable object is a real-time Three.js scene with PBR materials.
 */
export const GAMES = [
  {
    id:"bubble", title:"Bubble Studio", category:"pop",
    subtitle:"Soft silicone. Crisp little pops.",
    description:"A close-up sheet of translucent silicone air pockets with a soft, springy response.",
    instruction:"Press or drag across the raised bubbles. Each one softly collapses with a tiny pop.",
    tag:"01 / POP & PRESS", palette:["#d9dce0","#8ba9a8"],
    mood:"A satisfying little release.", countLabel:"bubbles pressed", actions:45,
    coverX:"0%"
  },
  {
    id:"slime", title:"Cloud Slime", category:"texture",
    subtitle:"Pearlescent, glossy, slow-moving.",
    description:"A luminous pool of cloud slime with tiny air pearls, gentle stretch and a slow wobble.",
    instruction:"Press and drag the surface. Let go and watch the glossy slime gently settle.",
    tag:"02 / SOFT TEXTURES", palette:["#c7d4df","#8f8eb9"],
    mood:"Soft, slow, and endlessly squishy.", countLabel:"squishes", actions:20,
    coverX:"25%"
  },
  {
    id:"zen", title:"Zen Garden", category:"create",
    subtitle:"Fine sand. Delicate, flowing grooves.",
    description:"A miniature Japanese-inspired garden with fine mineral sand, smooth stones and a wooden rake.",
    instruction:"Drag slowly through the sand to draw curved grooves. Move the stones to change the pattern.",
    tag:"03 / QUIET RITUALS", palette:["#d8c3a4","#8c8876"],
    mood:"Make a quiet pattern.", countLabel:"garden strokes", actions:18,
    coverX:"50%"
  },
  {
    id:"soap", title:"Soap Atelier", category:"texture",
    subtitle:"Satin soap and delicate little curls.",
    description:"A premium botanical soap bar with a pearly surface and soft shavings that gather as you work.",
    instruction:"Swipe slowly across the soap to create fine curls and little shavings.",
    tag:"04 / SLOW CRAFT", palette:["#e6d9d8","#bba9a4"],
    mood:"A slow, tidy little ritual.", countLabel:"shavings made", actions:18,
    coverX:"75%"
  },
  {
    id:"crystal", title:"Crystal Polish", category:"care",
    subtitle:"Clear facets. Light-catching edges.",
    description:"A faceted crystal specimen on a stone pedestal. Polish it and watch the light travel through it.",
    instruction:"Rub the crystal in gentle circles to smooth its surface and bring back its clarity.",
    tag:"05 / LIGHT & FORM", palette:["#c5d4e4","#8b9fb4"],
    mood:"A little light, uncovered.", countLabel:"polish passes", actions:25,
    coverX:"100%"
  }
];

export const CATEGORIES = [
  {id:"all",label:"Everything"},
  {id:"pop",label:"Pop & press"},
  {id:"texture",label:"Soft textures"},
  {id:"create",label:"Quiet rituals"},
  {id:"care",label:"Light & polish"},
  {id:"saved",label:"♡ Saved"}
];

export const getGame = id => GAMES.find(game => game.id === id);
