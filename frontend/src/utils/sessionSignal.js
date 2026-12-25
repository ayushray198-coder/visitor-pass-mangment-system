let sessionKnown = false;

export const setSessionKnown = (value) => { sessionKnown = Boolean(value); };
export const hasKnownSession = () => sessionKnown;
