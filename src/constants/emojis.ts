/** Discord emojis: custom ones as `<:name:id>`, built-in ones as `:name:`. */
export const EMOJIS = {
  CURRENCY: '<:silver:1401279198571790346>',
  CURRENCY_TAILS: '<:silver_reverse:1401279283040620606>',
  CUSTOM: {
    /** Animated emojis have an extra "a" before the name. */
    ARRIVE: '<a:athena1Arrive:1251686415603863562>',
    BOT: '<:athena1Bot:1092867248814821466>',
    OWL: '<:owlSub:1213997322586038352>',
  },
  GAMBLE: {
    LOST: '<:money_wings:1506505394069962842>',
    INVALID: ':neutral_face:',
    WIN: '<:money_bag:1494638092936806492>',
  },
  GIVE: {
    INVALID: ':neutral_face:',
  },
  POKEMON: {
    POKEBALL: '<:pokeball:1487196742410571907>',
    GREATBALL: '<:greatball:1487196739621617665>',
    ULTRABALL: '<:ultraball:1487196743593361548>',
    MASTERBALL: '<:masterball:1487196740988960829>',
    BUG: '<:bug:1488379047707938826>',
    DARK: '<:dark:1488379048609714356>',
    DRAGON: '<:dragon:1488379049997762641>',
    ELECTRIC: '<:electric:1488379051008852029>',
    FAIRY: '<:fairy:1488379052661145752>',
    FIGHTING: '<:fighting:1488379053537759232>',
    FIRE: '<:fire:1488379055509209169>',
    FLYING: '<:flying:1488379056809447514>',
    GHOST: '<:ghost:1488379057753034802>',
    GRASS: '<:grass:1488379058688364625>',
    GROUND: '<:ground:1488379059904974968>',
    ICE: '<:ice:1488379061049884874>',
    NORMAL: '<:normal:1488379061934751745>',
    POISON: '<:poison:1488379063096705125>',
    PSYCHIC: '<:psychic:1488379064090755302>',
    ROCK: '<:rock:1488379065802035383>',
    STEEL: '<:steel:1488379067299270816>',
    WATER: '<:water:1488379068578791545>',
  },
  STAR: {
    EMBED: ':sparkles:',
    INVALID: ':neutral_face:',
  },
};

/** Twitch chat emotes, by name. */
export const EMOTES = {
  GAMBLE: {
    LOST: 'TearGlove',
    INVALID: 'GivePLZ',
    WIN: 'PopNemo',
  },
  HUG: {
    LEFT: 'GivePLZ',
    RIGHT: 'TakeNRG',
  },
  LURK: {
    DEFAULT: 'ScaredyCat',
  },
  REDEEM: {
    COMPETITIVE: 'GoldPLZ',
    QUICKPLAY: 'GivePLZ',
  },
  REMINDER: {
    POSITIVITY: 'DinoDance',
  },
};
